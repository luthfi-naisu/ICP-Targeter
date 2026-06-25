import { Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { OutreachGenerator } from "@/components/outreach/outreach-generator";
import { formatDate } from "@/lib/utils";
import type { OutreachCampaign } from "@/types/database";

export default async function OutreachPage({
  searchParams,
}: {
  searchParams: Promise<{ outlook?: string }>;
}) {
  const { outlook: defaultOutlookId } = await searchParams;
  const supabase = await createClient();

  const [{ data: campaigns }, { data: deals }, { data: outlooks }] = await Promise.all([
    supabase
      .schema("crm")
      .from("outreach_campaigns")
      .select("*, company:companies(name), contact:contacts(full_name)")
      .order("created_at", { ascending: false }),
    supabase
      .schema("crm")
      .from("deals")
      .select("id, name, company:companies(name)")
      .not("stage", "in", '("won","lost")')
      .order("created_at", { ascending: false }),
    supabase
      .schema("crm")
      .from("market_outlooks")
      .select("id, industry, region")
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Outreach Playbook</h1>
        <p className="text-muted-foreground mt-1">
          AI-powered personalized outreach campaigns
        </p>
      </div>

      <Suspense fallback={null}>
        <OutreachGenerator
          deals={(deals ?? []) as Array<{ id: string; name: string; company: { name: string } | null }>}
          outlooks={outlooks ?? []}
          defaultOutlookId={defaultOutlookId}
        />
      </Suspense>

      <Card>
        <CardHeader>
          <CardTitle>Campaigns ({campaigns?.length ?? 0})</CardTitle>
        </CardHeader>
        <CardContent>
          {!campaigns?.length ? (
            <p className="text-sm text-muted-foreground">No campaigns yet. Generate your first playbook above.</p>
          ) : (
            <div className="space-y-2">
              {(campaigns as OutreachCampaign[]).map((c) => (
                <Link
                  key={c.id}
                  href={`/outreach/${c.id}`}
                  className="flex items-center justify-between rounded-lg border p-4 hover:bg-accent transition-colors"
                >
                  <div>
                    <p className="font-medium">{c.subject_line ?? "Untitled Campaign"}</p>
                    <p className="text-sm text-muted-foreground">
                      {(c.company as { name?: string })?.name ?? "—"} ·{" "}
                      {(c.contact as { full_name?: string })?.full_name ?? "—"} ·{" "}
                      {formatDate(c.created_at)}
                    </p>
                  </div>
                  <Badge variant="secondary">{c.status}</Badge>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
