"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Target, Play, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  createIcpProfile,
  synthesizeIcpCriteria,
  runLookalikeDiscovery,
} from "@/lib/actions/icp";
import { formatDate } from "@/lib/utils";
import type { Company, IcpCriteria, LookalikeRun } from "@/types/database";

type Step = 1 | 2 | 3;

export function IcpAnalyzerWizard({
  companies,
  recentRuns,
}: {
  companies: Company[];
  recentRuns: LookalikeRun[];
}) {
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [profileName, setProfileName] = useState("");
  const [criteria, setCriteria] = useState<IcpCriteria | null>(null);
  const [profileId, setProfileId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [runProgress, setRunProgress] = useState(0);

  const wonCompanies = companies.filter((c) => c.icp_score >= 70);

  function toggleCompany(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 20 ? [...prev, id] : prev
    );
  }

  async function handleSynthesize() {
    if (selectedIds.length === 0) return;
    setLoading(true);
    setError(null);
    const result = await synthesizeIcpCriteria(selectedIds);
    setLoading(false);
    if (result.error) {
      setError(result.error);
    } else if (result.criteria) {
      setCriteria(result.criteria);
      setStep(2);
    }
  }

  async function handleCreateProfile() {
    if (!criteria || !profileName) return;
    setLoading(true);
    const result = await createIcpProfile({
      name: profileName,
      sourceCompanyIds: selectedIds,
      criteria,
    });
    setLoading(false);
    if (result.error) {
      setError(result.error);
    } else if (result.profile) {
      setProfileId(result.profile.id);
      setStep(3);
    }
  }

  async function handleRunDiscovery() {
    if (!profileId) return;
    setLoading(true);
    setRunProgress(10);
    setError(null);

    const progressInterval = setInterval(() => {
      setRunProgress((p) => Math.min(p + 5, 90));
    }, 500);

    const result = await runLookalikeDiscovery(profileId);
    clearInterval(progressInterval);
    setRunProgress(100);
    setLoading(false);

    if (result.error) {
      setError(result.error);
    } else if (result.runId) {
      router.push(`/icp-analyzer/runs/${result.runId}`);
      router.refresh();
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">ICP Analyzer</h1>
        <p className="text-muted-foreground mt-1">
          Define your ideal customer profile and discover lookalike prospects
        </p>
      </div>

      <div className="flex items-center gap-2">
        {[1, 2, 3].map((s) => (
          <div key={s} className="flex items-center gap-2">
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium ${
                step >= s ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
              }`}
            >
              {step > s ? <CheckCircle2 className="h-4 w-4" /> : s}
            </div>
            <span className="text-sm hidden sm:inline">
              {s === 1 ? "Select Clients" : s === 2 ? "Review ICP" : "Run Discovery"}
            </span>
            {s < 3 && <div className="h-px w-8 bg-border" />}
          </div>
        ))}
      </div>

      {error && (
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Step 1: Select Successful Clients</CardTitle>
            <CardDescription>
              Choose up to 20 high-margin clients to analyze ({selectedIds.length}/20 selected)
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3 max-h-96 overflow-y-auto">
              {(wonCompanies.length ? wonCompanies : companies).map((company) => (
                <button
                  key={company.id}
                  type="button"
                  onClick={() => toggleCompany(company.id)}
                  className={`text-left rounded-lg border p-3 transition-colors ${
                    selectedIds.includes(company.id)
                      ? "border-primary bg-primary/5"
                      : "hover:bg-accent"
                  }`}
                >
                  <p className="font-medium text-sm">{company.name}</p>
                  <p className="text-xs text-muted-foreground">{company.industry ?? "—"}</p>
                  <Badge variant="secondary" className="mt-1 text-xs">
                    ICP {company.icp_score}
                  </Badge>
                </button>
              ))}
            </div>
            <Button onClick={handleSynthesize} disabled={loading || selectedIds.length === 0}>
              <Target className="h-4 w-4 mr-1" />
              {loading ? "Analyzing..." : "Synthesize ICP Criteria"}
            </Button>
          </CardContent>
        </Card>
      )}

      {step === 2 && criteria && (
        <Card>
          <CardHeader>
            <CardTitle>Step 2: Review ICP Criteria</CardTitle>
            <CardDescription>Refine before running lookalike discovery</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Profile Name</Label>
              <Input
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                placeholder="e.g. Sustainable Fashion Brands Q1 2026"
              />
            </div>
            <div className="rounded-lg border p-4 space-y-3 text-sm">
              {criteria.summary && <p className="font-medium">{criteria.summary}</p>}
              {criteria.industries?.length ? (
                <div>
                  <p className="text-muted-foreground mb-1">Industries</p>
                  <div className="flex flex-wrap gap-1">
                    {criteria.industries.map((i) => (
                      <Badge key={i} variant="secondary">{i}</Badge>
                    ))}
                  </div>
                </div>
              ) : null}
              {criteria.locations?.length ? (
                <div>
                  <p className="text-muted-foreground mb-1">Locations</p>
                  <div className="flex flex-wrap gap-1">
                    {criteria.locations.map((l) => (
                      <Badge key={l} variant="secondary">{l}</Badge>
                    ))}
                  </div>
                </div>
              ) : null}
              {criteria.technographics?.length ? (
                <div>
                  <p className="text-muted-foreground mb-1">Technographics</p>
                  <div className="flex flex-wrap gap-1">
                    {criteria.technographics.map((t) => (
                      <Badge key={t} variant="outline">{t}</Badge>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setStep(1)}>Back</Button>
              <Button onClick={handleCreateProfile} disabled={loading || !profileName}>
                {loading ? "Saving..." : "Save & Continue"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === 3 && (
        <Card>
          <CardHeader>
            <CardTitle>Step 3: Run Lookalike Discovery</CardTitle>
            <CardDescription>
              Search for up to 300 similar companies and decision-maker contacts
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {loading && (
              <div className="space-y-2">
                <Progress value={runProgress} />
                <p className="text-sm text-muted-foreground">Discovering lookalike companies...</p>
              </div>
            )}
            <Button onClick={handleRunDiscovery} disabled={loading}>
              <Play className="h-4 w-4 mr-1" />
              {loading ? "Running..." : "Start Discovery"}
            </Button>
          </CardContent>
        </Card>
      )}

      {recentRuns.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recent Runs</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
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
                    {formatDate(run.created_at)} · {run.total_found} companies
                  </p>
                </div>
                <Badge
                  variant={
                    run.status === "completed" ? "success" : run.status === "failed" ? "destructive" : "secondary"
                  }
                >
                  {run.status}
                </Badge>
              </Link>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
