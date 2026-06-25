import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  isCompanyEnrichConfigured,
} from "@/lib/integrations/companyenrich";
import { isApolloConfigured } from "@/lib/integrations/apollo";
import { isPerplexityConfigured } from "@/lib/integrations/perplexity";
import { isResendConfigured } from "@/lib/integrations/resend";

function StatusBadge({ configured }: { configured: boolean }) {
  return (
    <Badge variant={configured ? "success" : "warning"}>
      {configured ? "Configured" : "Mock / Not set"}
    </Badge>
  );
}

export default function SettingsPage() {
  const integrations = [
    { name: "Supabase", env: "NEXT_PUBLIC_SUPABASE_URL", configured: !!process.env.NEXT_PUBLIC_SUPABASE_URL },
    { name: "Anthropic AI", env: "ANTHROPIC_API_KEY", configured: !!process.env.ANTHROPIC_API_KEY },
    { name: "OpenAI (fallback)", env: "OPENAI_API_KEY", configured: !!process.env.OPENAI_API_KEY },
    { name: "CompanyEnrich", env: "COMPANYENRICH_API_KEY", configured: isCompanyEnrichConfigured() },
    { name: "Apollo.io", env: "APOLLO_API_KEY", configured: isApolloConfigured() },
    { name: "Perplexity Sonar", env: "PERPLEXITY_API_KEY", configured: isPerplexityConfigured() },
    { name: "Resend Email", env: "RESEND_API_KEY", configured: isResendConfigured() },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="text-muted-foreground mt-1">
          API configuration and workspace preferences
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>API Integrations</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {integrations.map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between rounded-lg border p-4"
              >
                <div>
                  <p className="font-medium">{item.name}</p>
                  <p className="text-xs text-muted-foreground font-mono">{item.env}</p>
                </div>
                <StatusBadge configured={item.configured} />
              </div>
            ))}
          </div>
          <p className="text-sm text-muted-foreground mt-4">
            Unconfigured APIs use mock data for local development. Set environment variables in{" "}
            <code className="text-xs bg-muted px-1 rounded">.env.local</code> or Vercel project settings.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Database Setup</CardTitle>
        </CardHeader>
        <CardContent className="text-sm space-y-2">
          <p>Run the SQL migration in Supabase SQL Editor:</p>
          <code className="block bg-muted p-3 rounded text-xs">
            supabase/migrations/001_crm_schema.sql
          </code>
          <p className="text-muted-foreground">
            Then seed demo data: <code className="bg-muted px-1 rounded">npm run db:seed</code>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
