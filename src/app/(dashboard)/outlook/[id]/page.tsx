import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { OutlookReportViewer } from "@/components/outlook/outlook-report-viewer";
import type { MarketOutlook } from "@/types/database";

export default async function OutlookDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: outlook } = await supabase
    .schema("crm")
    .from("market_outlooks")
    .select("*")
    .eq("id", id)
    .single();

  if (!outlook) notFound();

  return <OutlookReportViewer outlook={outlook as MarketOutlook} />;
}
