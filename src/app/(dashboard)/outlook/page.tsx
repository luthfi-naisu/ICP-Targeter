import { createClient } from "@/lib/supabase/server";
import { OutlookBuilder } from "@/components/outlook/outlook-builder";
import type { MarketOutlook } from "@/types/database";

export default async function OutlookPage() {
  const supabase = await createClient();

  const { data: outlooks } = await supabase
    .schema("crm")
    .from("market_outlooks")
    .select("*")
    .order("created_at", { ascending: false });

  return <OutlookBuilder outlooks={(outlooks ?? []) as MarketOutlook[]} />;
}
