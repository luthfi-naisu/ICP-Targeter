import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDate } from "@/lib/utils";
import { CreateContactForm } from "@/components/leads/create-contact-form";

export default async function CompanyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: company } = await supabase
    .schema("crm")
    .from("companies")
    .select("*")
    .eq("id", id)
    .single();

  if (!company) notFound();

  const [{ data: contacts }, { data: deals }] = await Promise.all([
    supabase.schema("crm").from("contacts").select("*").eq("company_id", id),
    supabase
      .schema("crm")
      .from("deals")
      .select("*")
      .eq("company_id", id)
      .order("created_at", { ascending: false }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/leads">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold">{company.name}</h1>
          <p className="text-muted-foreground">{company.domain ?? "No domain"}</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Firmographics</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Industry</span>
              <span>{company.industry ?? "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Employees</span>
              <span>{company.employee_count ?? "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Location</span>
              <span>{company.location ?? "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">ICP Score</span>
              <Badge>{company.icp_score}</Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Enrichment</span>
              <Badge variant="secondary">{company.enrichment_status}</Badge>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Contacts ({contacts?.length ?? 0})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <CreateContactForm companyId={id} />
            {!contacts?.length ? (
              <p className="text-sm text-muted-foreground">No contacts yet.</p>
            ) : (
              contacts.map((contact) => (
                <div key={contact.id} className="flex items-center justify-between rounded-lg border p-3">
                  <div>
                    <p className="font-medium">{contact.full_name}</p>
                    <p className="text-sm text-muted-foreground">{contact.title ?? "—"}</p>
                    {contact.email && (
                      <p className="text-sm flex items-center gap-1 mt-1">
                        <Mail className="h-3 w-3" /> {contact.email}
                      </p>
                    )}
                  </div>
                  {contact.linkedin_url && (
                    <Button variant="outline" size="sm" asChild>
                      <a href={contact.linkedin_url} target="_blank" rel="noopener noreferrer">
                        LinkedIn
                      </a>
                    </Button>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Deals</CardTitle>
        </CardHeader>
        <CardContent>
          {!deals?.length ? (
            <p className="text-sm text-muted-foreground">No deals for this company.</p>
          ) : (
            <div className="space-y-2">
              {deals.map((deal) => (
                <Link
                  key={deal.id}
                  href={`/leads/deals/${deal.id}`}
                  className="flex items-center justify-between rounded-lg border p-3 hover:bg-accent transition-colors"
                >
                  <div>
                    <p className="font-medium">{deal.name}</p>
                    <p className="text-xs text-muted-foreground">{formatDate(deal.created_at)}</p>
                  </div>
                  <div className="text-right">
                    <Badge variant="secondary">{deal.stage}</Badge>
                    <p className="text-sm mt-1">{formatCurrency(deal.amount)}</p>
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
