import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { OutreachCampaignEditor } from "@/components/outreach/outreach-campaign-editor";
import type { OutreachCampaign } from "@/types/database";

export default async function OutreachDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: campaign } = await supabase
    .schema("crm")
    .from("outreach_campaigns")
    .select("*")
    .eq("id", id)
    .single();

  if (!campaign) notFound();

  return <OutreachCampaignEditor campaign={campaign as OutreachCampaign} />;
}
