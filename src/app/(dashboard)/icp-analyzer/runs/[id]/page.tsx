import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { LookalikeRunResults } from "@/components/icp/lookalike-run-results";
import type { Company, LookalikeRun } from "@/types/database";

export default async function LookalikeRunPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: run } = await supabase
    .schema("crm")
    .from("lookalike_runs")
    .select("*, icp_profile:icp_profiles(name)")
    .eq("id", id)
    .single();

  if (!run) notFound();

  const { data: companies } = await supabase
    .schema("crm")
    .from("companies")
    .select("*")
    .eq("lookalike_run_id", id)
    .order("icp_score", { ascending: false });

  return (
    <LookalikeRunResults
      run={run as LookalikeRun}
      companies={(companies ?? []) as Company[]}
    />
  );
}
