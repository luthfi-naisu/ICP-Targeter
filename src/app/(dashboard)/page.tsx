import Link from "next/link";
import {
  Users,
  Target,
  Mail,
  TrendingUp,
  ArrowRight,
  DollarSign,
  Briefcase,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDate } from "@/lib/utils";
import { DEAL_STAGE_LABELS, DEAL_STAGE_COLORS, type DealStage } from "@/types/database";

export default async function DashboardPage() {
  const supabase = await createClient();

  const [
    { data: deals },
    { data: companies },
    { count: runCount },
    { data: recentRuns },
    { count: campaignCount },
    { count: outlookCount },
  ] = await Promise.all([
    supabase.schema("crm").from("deals").select("*, company:companies(name)"),
    supabase.schema("crm").from("companies").select("id"),
    supabase.schema("crm").from("lookalike_runs").select("*", { count: "exact", head: true }),
    supabase
      .schema("crm")
      .from("lookalike_runs")
      .select("*, icp_profile:icp_profiles(name)")
      .order("created_at", { ascending: false })
      .limit(5),
    supabase.schema("crm").from("outreach_campaigns").select("*", { count: "exact", head: true }),
    supabase.schema("crm").from("market_outlooks").select("*", { count: "exact", head: true }),
  ]);

  const activeDeals = (deals ?? []).filter((d) => !["won", "lost"].includes(d.stage));
  const pipelineValue = activeDeals.reduce((sum, d) => sum + (Number(d.amount) || 0), 0);
  const wonDeals = (deals ?? []).filter((d) => d.stage === "won");
  const wonValue = wonDeals.reduce((sum, d) => sum + (Number(d.amount) || 0), 0);

  const stageCounts = (deals ?? []).reduce(
    (acc, d) => {
      acc[d.stage as DealStage] = (acc[d.stage as DealStage] ?? 0) + 1;
      return acc;
    },
    {} as Record<DealStage, number>
  );

  const quickActions = [
    { href: "/leads", label: "Manage Pipeline", icon: Users, desc: "Kanban & deals" },
    { href: "/icp-analyzer", label: "Find Lookalikes", icon: Target, desc: "ICP discovery" },
    { href: "/outreach", label: "Create Outreach", icon: Mail, desc: "AI playbooks" },
    { href: "/outlook", label: "Market Research", icon: TrendingUp, desc: "Industry intel" },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-1">
          Your Go-to-Market command center
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pipeline Value
            </CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(pipelineValue)}</div>
            <p className="text-xs text-muted-foreground">{activeDeals.length} active deals</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Won Revenue
            </CardTitle>
            <Briefcase className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(wonValue)}</div>
            <p className="text-xs text-muted-foreground">{wonDeals.length} deals won</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Companies
            </CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{companies?.length ?? 0}</div>
            <p className="text-xs text-muted-foreground">{runCount ?? 0} lookalike runs</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              AI Outputs
            </CardTitle>
            <Mail className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{(campaignCount ?? 0) + (outlookCount ?? 0)}</div>
            <p className="text-xs text-muted-foreground">
              {campaignCount ?? 0} campaigns · {outlookCount ?? 0} outlooks
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Pipeline by Stage</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {(["lead", "discovery", "proposal", "negotiation", "won", "lost"] as DealStage[]).map(
                (stage) => (
                  <div key={stage} className="flex items-center justify-between">
                    <Badge className={DEAL_STAGE_COLORS[stage]}>
                      {DEAL_STAGE_LABELS[stage]}
                    </Badge>
                    <span className="font-medium">{stageCounts[stage] ?? 0}</span>
                  </div>
                )
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent Lookalike Runs</CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/icp-analyzer">
                View all <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {!recentRuns?.length ? (
              <p className="text-sm text-muted-foreground">No lookalike runs yet.</p>
            ) : (
              <div className="space-y-3">
                {recentRuns.map((run) => (
                  <Link
                    key={run.id}
                    href={`/icp-analyzer/runs/${run.id}`}
                    className="flex items-center justify-between rounded-lg border p-3 hover:bg-accent transition-colors"
                  >
                    <div>
                      <p className="font-medium text-sm">
                        {(run.icp_profile as { name?: string })?.name ?? "ICP Run"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(run.created_at)} · {run.total_found} found
                      </p>
                    </div>
                    <Badge
                      variant={
                        run.status === "completed"
                          ? "success"
                          : run.status === "failed"
                            ? "destructive"
                            : "secondary"
                      }
                    >
                      {run.status}
                    </Badge>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div>
        <h2 className="text-lg font-semibold mb-4">Quick Actions</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Link key={action.href} href={action.href}>
                <Card className="hover:bg-accent/50 transition-colors cursor-pointer h-full">
                  <CardContent className="pt-6">
                    <Icon className="h-8 w-8 text-primary mb-3" />
                    <p className="font-medium">{action.label}</p>
                    <p className="text-sm text-muted-foreground">{action.desc}</p>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
