"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { generateOutreachPlaybook } from "@/lib/actions/outreach";
import type { OutreachCampaign } from "@/types/database";

export function DealOutreachPanel({
  dealId,
  contacts,
  campaigns,
}: {
  dealId: string;
  contacts: Array<{ id: string; full_name: string; title: string | null; email: string | null }>;
  campaigns: OutreachCampaign[];
  marketOutlookId?: string;
}) {
  const router = useRouter();
  const [contactId, setContactId] = useState(contacts[0]?.id ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGenerate() {
    setLoading(true);
    setError(null);
    const result = await generateOutreachPlaybook({
      dealId,
      contactId: contactId || undefined,
    });
    setLoading(false);
    if (result.error) {
      setError(result.error);
    } else if (result.campaign) {
      router.push(`/outreach/${result.campaign.id}`);
      router.refresh();
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Generate Outreach Playbook</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Target Contact</p>
              <Select value={contactId} onValueChange={setContactId}>
                <SelectTrigger className="w-56">
                  <SelectValue placeholder="Select contact" />
                </SelectTrigger>
                <SelectContent>
                  {contacts.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.full_name} {c.title ? `· ${c.title}` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button onClick={handleGenerate} disabled={loading || !contactId}>
              <Sparkles className="h-4 w-4 mr-1" />
              {loading ? "Generating..." : "Generate Playbook"}
            </Button>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </CardContent>
      </Card>

      {campaigns.length > 0 && (
        <div className="space-y-2">
          <h3 className="font-medium">Existing Campaigns</h3>
          {campaigns.map((c) => (
            <Link key={c.id} href={`/outreach/${c.id}`}>
              <Card className="hover:bg-accent/50 transition-colors">
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <p className="font-medium">{c.subject_line ?? "Untitled"}</p>
                    <p className="text-sm text-muted-foreground line-clamp-1">
                      {c.executive_summary}
                    </p>
                  </div>
                  <Badge variant="secondary">{c.status}</Badge>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
