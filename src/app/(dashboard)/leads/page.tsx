import { createClient } from "@/lib/supabase/server";
import { LeadsPageClient } from "@/components/leads/deal-kanban";

export default async function LeadsPage() {
  const supabase = await createClient();

  const [{ data: deals }, { data: companies }] = await Promise.all([
    supabase
      .schema("crm")
      .from("deals")
      .select("*, company:companies(name)")
      .order("created_at", { ascending: false }),
    supabase
      .schema("crm")
      .from("companies")
      .select("id, name, industry, icp_score")
      .order("name"),
  ]);

  return (
    <LeadsPageClient
      deals={(deals ?? []) as Parameters<typeof LeadsPageClient>[0]["deals"]}
      companies={companies ?? []}
    />
  );
}
