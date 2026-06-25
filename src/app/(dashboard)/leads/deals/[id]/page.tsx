import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatCurrency, formatDate } from "@/lib/utils";
import { DEAL_STAGE_LABELS, DEAL_STAGE_COLORS } from "@/types/database";
import { DealOutreachPanel } from "@/components/outreach/deal-outreach-panel";

export default async function DealDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: deal } = await supabase
    .schema("crm")
    .from("deals")
    .select("*, company:companies(*), contact:contacts(*)")
    .eq("id", id)
    .single();

  if (!deal) notFound();

  const { data: campaigns } = await supabase
    .schema("crm")
    .from("outreach_campaigns")
    .select("*")
    .eq("deal_id", id)
    .order("created_at", { ascending: false });

  const { data: contacts } = await supabase
    .schema("crm")
    .from("contacts")
    .select("id, full_name, title, email")
    .eq("company_id", deal.company_id);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/leads">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold">{deal.name}</h1>
            <Badge className={DEAL_STAGE_COLORS[deal.stage]}>
              {DEAL_STAGE_LABELS[deal.stage]}
            </Badge>
          </div>
          <p className="text-muted-foreground">
            {(deal.company as { name?: string })?.name} · {formatDate(deal.created_at)}
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Amount</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{formatCurrency(deal.amount)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Close Date</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{formatDate(deal.close_date)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Contact</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-medium">
              {(deal.contact as { full_name?: string })?.full_name ?? "Not assigned"}
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="outreach">Outreach</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <Card>
            <CardHeader>
              <CardTitle>Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm whitespace-pre-wrap">{deal.notes ?? "No notes yet."}</p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="outreach">
          <DealOutreachPanel
            dealId={id}
            contacts={contacts ?? []}
            campaigns={campaigns ?? []}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
