"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { generateOutreachPlaybook } from "@/lib/actions/outreach";

export function OutreachGenerator({
  deals,
  outlooks,
  defaultOutlookId,
}: {
  deals: Array<{ id: string; name: string; company: { name: string } | null }>;
  outlooks: Array<{ id: string; industry: string; region: string | null }>;
  defaultOutlookId?: string;
}) {
  const router = useRouter();
  const [dealId, setDealId] = useState("");
  const [outlookId, setOutlookId] = useState(defaultOutlookId ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGenerate() {
    if (!dealId) return;
    setLoading(true);
    setError(null);
    const result = await generateOutreachPlaybook({
      dealId,
      marketOutlookId: outlookId || undefined,
    });
    setLoading(false);
    if (result.error) {
      setError(result.error);
    } else if (result.campaign) {
      router.push(`/outreach/${result.campaign.id}`);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Generate New Playbook</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-end gap-4">
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">Deal *</p>
            <Select value={dealId} onValueChange={setDealId}>
              <SelectTrigger className="w-64">
                <SelectValue placeholder="Select deal" />
              </SelectTrigger>
              <SelectContent>
                {deals.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.name} {d.company ? `· ${d.company.name}` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">Market Outlook (optional)</p>
            <Select value={outlookId || "none"} onValueChange={(v) => setOutlookId(v === "none" ? "" : v)}>
              <SelectTrigger className="w-64">
                <SelectValue placeholder="None" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None</SelectItem>
                {outlooks.map((o) => (
                  <SelectItem key={o.id} value={o.id}>
                    {o.industry} {o.region ? `· ${o.region}` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button onClick={handleGenerate} disabled={loading || !dealId}>
            <Sparkles className="h-4 w-4 mr-1" />
            {loading ? "Generating..." : "Generate"}
          </Button>
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
      </CardContent>
    </Card>
  );
}
