"use client";

import Link from "next/link";
import ReactMarkdown from "react-markdown";
import { ArrowLeft, ExternalLink, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import type { MarketOutlook, Citation } from "@/types/database";

export function OutlookReportViewer({ outlook }: { outlook: MarketOutlook }) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/outlook">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold">{outlook.industry}</h1>
            <p className="text-muted-foreground">
              {outlook.region ?? "Global"} · {formatDate(outlook.created_at)}
            </p>
          </div>
        </div>
        <Button asChild>
          <Link href={`/outreach?outlook=${outlook.id}`}>
            <Mail className="h-4 w-4 mr-1" />
            Use in Outreach
          </Link>
        </Button>
      </div>

      {outlook.focus_areas?.length ? (
        <div className="flex flex-wrap gap-2">
          {outlook.focus_areas.map((f) => (
            <Badge key={f} variant="secondary">{f}</Badge>
          ))}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Strategic Analysis</CardTitle>
          </CardHeader>
          <CardContent>
            <article className="prose prose-sm max-w-none dark:prose-invert">
              <ReactMarkdown>{outlook.narrative ?? "No content generated."}</ReactMarkdown>
            </article>
            <p className="text-xs text-muted-foreground mt-6 italic">
              Citations should be verified manually before use in client presentations.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Citations ({(outlook.citations as Citation[])?.length ?? 0})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {!outlook.citations?.length ? (
              <p className="text-sm text-muted-foreground">No citations available.</p>
            ) : (
              (outlook.citations as Citation[]).map((c, i) => (
                <a
                  key={i}
                  href={c.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start gap-2 rounded-lg border p-3 text-sm hover:bg-accent transition-colors"
                >
                  <ExternalLink className="h-4 w-4 mt-0.5 shrink-0 text-muted-foreground" />
                  <div>
                    <p className="font-medium line-clamp-2">{c.title ?? c.url}</p>
                    <p className="text-xs text-muted-foreground truncate">{c.url}</p>
                  </div>
                </a>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
