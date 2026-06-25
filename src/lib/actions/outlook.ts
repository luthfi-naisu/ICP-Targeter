"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { generateMarketOutlookSafe } from "@/lib/integrations/perplexity";

export async function createMarketOutlook(data: {
  industry: string;
  region?: string;
  focusAreas?: string[];
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const queryPrompt = `Marketing intelligence for ${data.industry}${data.region ? ` in ${data.region}` : ""}${data.focusAreas?.length ? ` — focus: ${data.focusAreas.join(", ")}` : ""}`;

  try {
    const result = await generateMarketOutlookSafe({
      industry: data.industry,
      region: data.region,
      focusAreas: data.focusAreas,
    });

    const { data: outlook, error } = await supabase
      .schema("crm")
      .from("market_outlooks")
      .insert({
        industry: data.industry,
        region: data.region ?? null,
        focus_areas: data.focusAreas ?? [],
        query_prompt: queryPrompt,
        narrative: result.narrative,
        citations: result.citations,
        search_results: result.searchResults,
        created_by: user?.id,
      })
      .select()
      .single();

    if (error) return { error: error.message };

    revalidatePath("/outlook");
    return { outlook };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Failed to generate outlook" };
  }
}

export async function deleteMarketOutlook(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.schema("crm").from("market_outlooks").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/outlook");
  return { success: true };
}
