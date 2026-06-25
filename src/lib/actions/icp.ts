"use server";

import { generateObject } from "ai";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  getIcpSynthesisModel,
  ICP_SYNTHESIS_SYSTEM_PROMPT,
} from "@/lib/ai/models";
import { icpCriteriaSchema } from "@/lib/ai/schemas/outreach";
import {
  enrichCompanySafe,
  findSimilarCompaniesSafe,
  synthesizeCriteriaFromCompanies,
  type EnrichedCompany,
} from "@/lib/integrations/companyenrich";
import { searchPeopleByDomainSafe } from "@/lib/integrations/apollo";
import { sleep } from "@/lib/utils";
import type { IcpCriteria } from "@/types/database";

export async function createIcpProfile(data: {
  name: string;
  sourceCompanyIds: string[];
  criteria?: IcpCriteria;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile, error } = await supabase
    .schema("crm")
    .from("icp_profiles")
    .insert({
      name: data.name,
      source_company_ids: data.sourceCompanyIds,
      synthesized_criteria: data.criteria ?? {},
      created_by: user?.id,
    })
    .select()
    .single();

  if (error) return { error: error.message };
  revalidatePath("/icp-analyzer");
  return { profile };
}

export async function synthesizeIcpCriteria(companyIds: string[]) {
  const supabase = await createClient();

  const { data: companies, error } = await supabase
    .schema("crm")
    .from("companies")
    .select("*")
    .in("id", companyIds);

  if (error) return { error: error.message };
  if (!companies?.length) return { error: "No companies found" };

  const enriched: EnrichedCompany[] = [];
  for (const company of companies) {
    if (company.domain) {
      try {
        const data = await enrichCompanySafe(company.domain);
        enriched.push(data);
      } catch {
        enriched.push({
          domain: company.domain,
          name: company.name,
          industry: company.industry ?? undefined,
          employee_count: company.employee_count ?? undefined,
          location: company.location ?? undefined,
        });
      }
    } else {
      enriched.push({
        domain: company.name.toLowerCase().replace(/\s+/g, "") + ".com",
        name: company.name,
        industry: company.industry ?? undefined,
        employee_count: company.employee_count ?? undefined,
        location: company.location ?? undefined,
      });
    }
  }

  let criteria: IcpCriteria = synthesizeCriteriaFromCompanies(enriched);

  try {
    const { object } = await generateObject({
      model: getIcpSynthesisModel(),
      schema: icpCriteriaSchema,
      system: ICP_SYNTHESIS_SYSTEM_PROMPT,
      prompt: `Analyze these successful client profiles and synthesize ICP criteria:\n${JSON.stringify(enriched, null, 2)}`,
    });
    criteria = { ...criteria, ...object };
  } catch {
    // Fall back to rule-based synthesis
  }

  return { criteria, enrichedCount: enriched.length };
}

export async function runLookalikeDiscovery(icpProfileId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile, error: profileError } = await supabase
    .schema("crm")
    .from("icp_profiles")
    .select("*")
    .eq("id", icpProfileId)
    .single();

  if (profileError || !profile) return { error: "ICP profile not found" };

  const { data: run, error: runError } = await supabase
    .schema("crm")
    .from("lookalike_runs")
    .insert({
      icp_profile_id: icpProfileId,
      status: "running",
      created_by: user?.id,
    })
    .select()
    .single();

  if (runError || !run) return { error: runError?.message ?? "Failed to create run" };

  revalidatePath("/icp-analyzer");

  try {
    const { data: sourceCompanies } = await supabase
      .schema("crm")
      .from("companies")
      .select("domain, name")
      .in("id", profile.source_company_ids);

    const domains = (sourceCompanies ?? [])
      .map((c) => c.domain)
      .filter((d): d is string => !!d);

    if (domains.length === 0) {
      throw new Error("Source companies have no domains for lookalike search");
    }

    const similar = await findSimilarCompaniesSafe(domains, 300);
    let imported = 0;

    for (let i = 0; i < similar.length; i++) {
      const s = similar[i];
      const icpScore = Math.round((s.similarity_score ?? 0.8) * 100);

      const { data: existing } = await supabase
        .schema("crm")
        .from("companies")
        .select("id")
        .eq("domain", s.domain)
        .maybeSingle();

      let companyId = existing?.id;

      if (!companyId) {
        const { data: company } = await supabase
          .schema("crm")
          .from("companies")
          .insert({
            name: s.name,
            domain: s.domain,
            industry: s.industry,
            employee_count: s.employee_count,
            location: s.location,
            icp_score: icpScore,
            enrichment_source: "companyenrich",
            enrichment_status: "enriched",
            lookalike_run_id: run.id,
          })
          .select("id")
          .single();

        companyId = company?.id;
      }

      if (companyId) {
        imported++;
        try {
          const people = await searchPeopleByDomainSafe(s.domain);
          for (const person of people.slice(0, 2)) {
            if (!person.email) continue;
            const { data: existingContact } = await supabase
              .schema("crm")
              .from("contacts")
              .select("id")
              .eq("company_id", companyId)
              .eq("email", person.email)
              .maybeSingle();

            if (!existingContact) {
              await supabase.schema("crm").from("contacts").insert({
                company_id: companyId,
                full_name:
                  person.name ??
                  `${person.first_name ?? ""} ${person.last_name ?? ""}`.trim(),
                title: person.title,
                email: person.email,
                linkedin_url: person.linkedin_url,
              });
            }
          }
        } catch {
          // Continue if contact search fails for one company
        }
      }

      if (i % 10 === 0) {
        await supabase
          .schema("crm")
          .from("lookalike_runs")
          .update({ total_found: imported })
          .eq("id", run.id);
      }

      if (i % 5 === 0) await sleep(100);
    }

    await supabase
      .schema("crm")
      .from("lookalike_runs")
      .update({
        status: "completed",
        total_found: imported,
        completed_at: new Date().toISOString(),
        api_metadata: { domains_searched: domains, similar_found: similar.length },
      })
      .eq("id", run.id);

    revalidatePath("/icp-analyzer");
    revalidatePath(`/icp-analyzer/runs/${run.id}`);
    revalidatePath("/leads");

    return { runId: run.id, imported };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    await supabase
      .schema("crm")
      .from("lookalike_runs")
      .update({ status: "failed", error_message: message })
      .eq("id", run.id);

    revalidatePath("/icp-analyzer");
    return { error: message, runId: run.id };
  }
}

export async function bulkImportToPipeline(runId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: companies, error } = await supabase
    .schema("crm")
    .from("companies")
    .select("id, name")
    .eq("lookalike_run_id", runId);

  if (error) return { error: error.message };

  let created = 0;
  for (const company of companies ?? []) {
    const { data: existing } = await supabase
      .schema("crm")
      .from("deals")
      .select("id")
      .eq("company_id", company.id)
      .limit(1);

    if (existing?.length) continue;

    const { error: dealError } = await supabase.schema("crm").from("deals").insert({
      name: `New opportunity — ${company.name}`,
      company_id: company.id,
      stage: "lead",
      owner_id: user?.id,
    });

    if (!dealError) created++;
  }

  revalidatePath("/leads");
  revalidatePath("/");
  return { created };
}
