"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Send, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { updateOutreachCampaign, sendTestEmail } from "@/lib/actions/outreach";
import type { OutreachCampaign, EmailSequenceDraft } from "@/types/database";

export function OutreachCampaignEditor({
  campaign,
}: {
  campaign: OutreachCampaign;
}) {
  const router = useRouter();
  const [subject, setSubject] = useState(campaign.subject_line ?? "");
  const [summary, setSummary] = useState(campaign.executive_summary ?? "");
  const [angle, setAngle] = useState(campaign.creative_angle ?? "");
  const [sequence, setSequence] = useState<EmailSequenceDraft[]>(
    (campaign.email_sequence as EmailSequenceDraft[]) ?? []
  );
  const [testEmail, setTestEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSave() {
    setSaving(true);
    await updateOutreachCampaign(campaign.id, {
      subject_line: subject,
      executive_summary: summary,
      creative_angle: angle,
      email_sequence: sequence,
    });
    setSaving(false);
    setMessage("Saved successfully");
    router.refresh();
  }

  async function handleSendTest() {
    if (!testEmail) return;
    setSending(true);
    const result = await sendTestEmail(campaign.id, testEmail);
    setSending(false);
    setMessage(result.error ?? "Test email sent!");
    router.refresh();
  }

  function updateSequence(index: number, field: keyof EmailSequenceDraft, value: string | number) {
    setSequence((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/outreach">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">Edit Campaign</h1>
          <Badge variant="secondary" className="mt-1">{campaign.status}</Badge>
        </div>
        <Button onClick={handleSave} disabled={saving}>
          <Save className="h-4 w-4 mr-1" />
          {saving ? "Saving..." : "Save"}
        </Button>
      </div>

      {message && (
        <div className="rounded-lg border bg-muted/50 p-3 text-sm">{message}</div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Campaign Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Subject Line</Label>
              <Input value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={75} />
            </div>
            <div className="space-y-2">
              <Label>Executive Summary</Label>
              <Textarea value={summary} onChange={(e) => setSummary(e.target.value)} rows={4} />
            </div>
            <div className="space-y-2">
              <Label>Creative Angle</Label>
              <Textarea value={angle} onChange={(e) => setAngle(e.target.value)} rows={3} />
            </div>
            {campaign.pain_points?.length ? (
              <div>
                <Label className="mb-2 block">Pain Points</Label>
                <ul className="list-disc list-inside text-sm space-y-1">
                  {(campaign.pain_points as string[]).map((p, i) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Send Test Email</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Recipient Email</Label>
              <Input
                type="email"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                placeholder="you@agency.com"
              />
            </div>
            <Button onClick={handleSendTest} disabled={sending || !testEmail}>
              <Send className="h-4 w-4 mr-1" />
              {sending ? "Sending..." : "Send Test (Day 1)"}
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Email Sequence</h2>
        {sequence.map((email, index) => (
          <Card key={index}>
            <CardHeader>
              <CardTitle className="text-base">Day {email.day}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-2">
                <Label>Body</Label>
                <Textarea
                  value={email.bodyContent}
                  onChange={(e) => updateSequence(index, "bodyContent", e.target.value)}
                  rows={6}
                />
              </div>
              <div className="space-y-2">
                <Label>Call to Action</Label>
                <Input
                  value={email.callToAction}
                  onChange={(e) => updateSequence(index, "callToAction", e.target.value)}
                />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
