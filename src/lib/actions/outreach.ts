"use server";

import { generateObject } from "ai";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  getOutreachModel,
  OUTREACH_SYSTEM_PROMPT,
} from "@/lib/ai/models";
import { outreachSchema } from "@/lib/ai/schemas/outreach";
import {
  buildOutreachEmailHtml,
  sendEmailSafe,
} from "@/lib/integrations/resend";

function mockOutreachCampaign(context: Record<string, unknown>) {
  const company = context.company as { name?: string; industry?: string } | undefined;
  const contact = context.contact as { full_name?: string; title?: string } | undefined;
  const companyName = company?.name ?? "your company";
  const contactName = contact?.full_name?.split(" ")[0] ?? "there";

  return {
    subjectLine: `Creative partnership idea for ${companyName}`,
    executiveSummary: `Personalized outreach targeting ${contactName} at ${companyName} in the ${company?.industry ?? "B2B"} space, focusing on brand differentiation and measurable campaign ROI.`,
    identifiedPainPoints: [
      "Increasing customer acquisition costs in competitive markets",
      "Need for differentiated brand storytelling",
      "Pressure to demonstrate marketing ROI to leadership",
    ],
    proposedCreativeAngle: `Position our agency as a strategic partner who understands ${company?.industry ?? "your industry"} — not just a vendor. Lead with a provocative creative concept tied to a current market trend.`,
    emailSequenceDrafts: [
      {
        day: 1,
        bodyContent: `Hi ${contactName},\n\nI noticed ${companyName} is navigating an interesting moment in ${company?.industry ?? "your market"}. We've helped similar brands increase engagement 2.3x through purpose-led creative campaigns.\n\nWould a 15-minute call to explore one specific idea be worth your time?`,
        callToAction: "Book a 15-min call",
      },
      {
        day: 3,
        bodyContent: `Hi ${contactName},\n\nFollowing up — I wanted to share a quick case study from a brand facing similar challenges. They saw a 40% lift in brand recall after repositioning their visual identity.\n\nHappy to walk through the approach if useful.`,
        callToAction: "See the case study",
      },
      {
        day: 7,
        bodyContent: `Hi ${contactName},\n\nLast note from me — if timing isn't right, no worries at all. I'll keep an eye on ${companyName}'s campaigns and reach out when I have something genuinely relevant.\n\nBest regards`,
        callToAction: "Reply anytime",
      },
    ],
  };
}

export async function generateOutreachPlaybook(params: {
  dealId?: string;
  contactId?: string;
  companyId?: string;
  marketOutlookId?: string;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let context: Record<string, unknown> = {};

  if (params.dealId) {
    const { data: deal } = await supabase
      .schema("crm")
      .from("deals")
      .select("*, company:companies(*), contact:contacts(*)")
      .eq("id", params.dealId)
      .single();
    context.deal = deal;
    if (deal?.company) context.company = deal.company;
    if (deal?.contact) context.contact = deal.contact;
  }

  if (params.companyId && !context.company) {
    const { data: company } = await supabase
      .schema("crm")
      .from("companies")
      .select("*")
      .eq("id", params.companyId)
      .single();
    context.company = company;
  }

  if (params.contactId && !context.contact) {
    const { data: contact } = await supabase
      .schema("crm")
      .from("contacts")
      .select("*")
      .eq("id", params.contactId)
      .single();
    context.contact = contact;
  }

  if (params.marketOutlookId) {
    const { data: outlook } = await supabase
      .schema("crm")
      .from("market_outlooks")
      .select("*")
      .eq("id", params.marketOutlookId)
      .single();
    context.marketOutlook = outlook;
  }

  try {
    let campaign;

    const hasAiKey =
      !!process.env.ANTHROPIC_API_KEY || !!process.env.OPENAI_API_KEY;

    if (hasAiKey) {
      const { object } = await generateObject({
        model: getOutreachModel(),
        schema: outreachSchema,
        system: OUTREACH_SYSTEM_PROMPT,
        prompt: `Generate a personalized outreach playbook based on this prospect context:\n${JSON.stringify(context, null, 2)}`,
      });
      campaign = object.outreachCampaign;
    } else {
      campaign = mockOutreachCampaign(context);
    }

    const { data: saved, error } = await supabase
      .schema("crm")
      .from("outreach_campaigns")
      .insert({
        deal_id: params.dealId ?? null,
        contact_id: params.contactId ?? (context.contact as { id?: string })?.id ?? null,
        company_id: params.companyId ?? (context.company as { id?: string })?.id ?? null,
        subject_line: campaign.subjectLine,
        executive_summary: campaign.executiveSummary,
        pain_points: campaign.identifiedPainPoints,
        creative_angle: campaign.proposedCreativeAngle,
        email_sequence: campaign.emailSequenceDrafts,
        market_outlook_id: params.marketOutlookId ?? null,
        status: "draft",
        created_by: user?.id,
      })
      .select()
      .single();

    if (error) return { error: error.message };

    revalidatePath("/outreach");
    if (params.dealId) revalidatePath(`/leads/deals/${params.dealId}`);

    return { campaign: saved, generated: campaign };
  } catch (err) {
    const message = err instanceof Error ? err.message : "AI generation failed";
    return { error: message };
  }
}

export async function updateOutreachCampaign(
  id: string,
  data: {
    subject_line?: string;
    executive_summary?: string;
    pain_points?: string[];
    creative_angle?: string;
    email_sequence?: Array<{ day: number; bodyContent: string; callToAction: string }>;
    status?: "draft" | "sent" | "archived";
  }
) {
  const supabase = await createClient();
  const { error } = await supabase
    .schema("crm")
    .from("outreach_campaigns")
    .update(data)
    .eq("id", id);

  if (error) return { error: error.message };
  revalidatePath("/outreach");
  revalidatePath(`/outreach/${id}`);
  return { success: true };
}

export async function sendTestEmail(campaignId: string, toEmail: string) {
  const supabase = await createClient();

  const { data: campaign, error } = await supabase
    .schema("crm")
    .from("outreach_campaigns")
    .select("*")
    .eq("id", campaignId)
    .single();

  if (error || !campaign) return { error: "Campaign not found" };

  const sequence = (campaign.email_sequence ?? []) as Array<{
    day: number;
    bodyContent: string;
    callToAction: string;
  }>;

  const firstEmail = sequence[0];
  if (!firstEmail) return { error: "No email sequence found" };

  try {
    await sendEmailSafe({
      to: toEmail,
      subject: campaign.subject_line ?? "Outreach Test",
      html: buildOutreachEmailHtml({
        subject: campaign.subject_line ?? "",
        body: firstEmail.bodyContent,
        cta: firstEmail.callToAction,
      }),
    });

    await supabase
      .schema("crm")
      .from("outreach_campaigns")
      .update({ status: "sent" })
      .eq("id", campaignId);

    revalidatePath(`/outreach/${campaignId}`);
    return { success: true };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Send failed" };
  }
}
