"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { bulkImportToPipeline } from "@/lib/actions/icp";
import { formatDate } from "@/lib/utils";
import type { Company, LookalikeRun } from "@/types/database";

export function LookalikeRunResults({
  run,
  companies,
}: {
  run: LookalikeRun;
  companies: Company[];
}) {
  const router = useRouter();
  const [importing, setImporting] = useState(false);
  const [imported, setImported] = useState<number | null>(null);

  async function handleImport() {
    setImporting(true);
    const result = await bulkImportToPipeline(run.id);
    setImporting(false);
    if (result.created != null) {
      setImported(result.created);
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/icp-analyzer">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold">
              {(run.icp_profile as { name?: string })?.name ?? "Lookalike Run"}
            </h1>
            <p className="text-muted-foreground">
              {formatDate(run.created_at)} · {run.total_found} companies found
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge
            variant={
              run.status === "completed" ? "success" : run.status === "failed" ? "destructive" : "secondary"
            }
          >
            {run.status}
          </Badge>
          {run.status === "completed" && (
            <Button onClick={handleImport} disabled={importing}>
              <Download className="h-4 w-4 mr-1" />
              {importing ? "Importing..." : imported != null ? `Imported ${imported}` : "Import to Pipeline"}
            </Button>
          )}
        </div>
      </div>

      {run.error_message && (
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
          {run.error_message}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Discovered Companies ({companies.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="p-2 text-left">Company</th>
                  <th className="p-2 text-left">Domain</th>
                  <th className="p-2 text-left">Industry</th>
                  <th className="p-2 text-left">Location</th>
                  <th className="p-2 text-left">ICP Score</th>
                </tr>
              </thead>
              <tbody>
                {companies.map((c) => (
                  <tr key={c.id} className="border-b hover:bg-muted/30">
                    <td className="p-2">
                      <Link href={`/leads/companies/${c.id}`} className="font-medium hover:underline">
                        {c.name}
                      </Link>
                    </td>
                    <td className="p-2 text-muted-foreground">{c.domain ?? "—"}</td>
                    <td className="p-2">{c.industry ?? "—"}</td>
                    <td className="p-2">{c.location ?? "—"}</td>
                    <td className="p-2">
                      <Badge variant="secondary">{c.icp_score}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
