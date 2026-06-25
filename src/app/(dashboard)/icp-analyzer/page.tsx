import { createClient } from "@/lib/supabase/server";
import { IcpAnalyzerWizard } from "@/components/icp/icp-analyzer-wizard";
import type { Company, LookalikeRun } from "@/types/database";

export default async function IcpAnalyzerPage() {
  const supabase = await createClient();

  const [{ data: companies }, { data: recentRuns }] = await Promise.all([
    supabase.schema("crm").from("companies").select("*").order("icp_score", { ascending: false }),
    supabase
      .schema("crm")
      .from("lookalike_runs")
      .select("*, icp_profile:icp_profiles(name)")
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  return (
    <IcpAnalyzerWizard
      companies={(companies ?? []) as Company[]}
      recentRuns={(recentRuns ?? []) as LookalikeRun[]}
    />
  );
}
