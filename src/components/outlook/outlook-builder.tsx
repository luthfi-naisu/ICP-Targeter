"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { TrendingUp, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { createMarketOutlook } from "@/lib/actions/outlook";
import { formatDate } from "@/lib/utils";
import type { MarketOutlook } from "@/types/database";

const FOCUS_OPTIONS = [
  "Competitive landscape",
  "Consumer sentiment",
  "Market trends",
  "Supply chain",
  "Digital transformation",
];

export function OutlookBuilder({
  outlooks,
}: {
  outlooks: MarketOutlook[];
}) {
  const router = useRouter();
  const [industry, setIndustry] = useState("");
  const [region, setRegion] = useState("");
  const [focusAreas, setFocusAreas] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggleFocus(area: string) {
    setFocusAreas((prev) =>
      prev.includes(area) ? prev.filter((a) => a !== area) : [...prev, area]
    );
  }

  async function handleGenerate() {
    if (!industry) return;
    setLoading(true);
    setError(null);
    const result = await createMarketOutlook({
      industry,
      region: region || undefined,
      focusAreas,
    });
    setLoading(false);
    if (result.error) {
      setError(result.error);
    } else if (result.outlook) {
      router.push(`/outlook/${result.outlook.id}`);
      router.refresh();
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Marketing Outlook Builder</h1>
        <p className="text-muted-foreground mt-1">
          Real-time industry intelligence powered by Perplexity Sonar
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Generate Market Report</CardTitle>
          <CardDescription>
            Build executive-grade marketing intelligence for your pitches
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Industry *</Label>
              <Input
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                placeholder="e.g. Electric Vehicles, Sustainable Fashion"
              />
            </div>
            <div className="space-y-2">
              <Label>Region</Label>
              <Input
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                placeholder="e.g. Southeast Asia, Europe"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Focus Areas</Label>
            <div className="flex flex-wrap gap-2">
              {FOCUS_OPTIONS.map((area) => (
                <button
                  key={area}
                  type="button"
                  onClick={() => toggleFocus(area)}
                  className={`rounded-full px-3 py-1 text-sm border transition-colors ${
                    focusAreas.includes(area)
                      ? "bg-primary text-primary-foreground border-primary"
                      : "hover:bg-accent"
                  }`}
                >
                  {area}
                </button>
              ))}
            </div>
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <Button onClick={handleGenerate} disabled={loading || !industry}>
            <Sparkles className="h-4 w-4 mr-1" />
            {loading ? "Researching..." : "Generate Outlook"}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Saved Reports ({outlooks.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!outlooks.length ? (
            <p className="text-sm text-muted-foreground">No reports yet.</p>
          ) : (
            <div className="space-y-2">
              {outlooks.map((o) => (
                <Link
                  key={o.id}
                  href={`/outlook/${o.id}`}
                  className="flex items-center justify-between rounded-lg border p-4 hover:bg-accent transition-colors"
                >
                  <div>
                    <p className="font-medium">{o.industry}</p>
                    <p className="text-sm text-muted-foreground">
                      {o.region ?? "Global"} · {formatDate(o.created_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {o.focus_areas?.slice(0, 2).map((f) => (
                      <Badge key={f} variant="outline" className="text-xs">{f}</Badge>
                    ))}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
