import { retryWithBackoff } from "@/lib/utils";
import type { IcpCriteria } from "@/types/database";

const BASE_URL = "https://api.companyenrich.com/v1";

function getApiKey(): string {
  const key = process.env.COMPANYENRICH_API_KEY;
  if (!key) throw new Error("COMPANYENRICH_API_KEY is not configured");
  return key;
}

async function companyEnrichFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  return retryWithBackoff(async () => {
    const res = await fetch(`${BASE_URL}${path}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${getApiKey()}`,
        "Content-Type": "application/json",
        ...options.headers,
      },
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`CompanyEnrich API error ${res.status}: ${text}`);
    }

    return res.json() as Promise<T>;
  });
}

export interface EnrichedCompany {
  domain: string;
  name: string;
  industry?: string;
  employee_count?: number;
  revenue?: number;
  location?: string;
  technologies?: string[];
  social_urls?: Record<string, string>;
  description?: string;
}

export interface SimilarCompany {
  domain: string;
  name: string;
  similarity_score?: number;
  industry?: string;
  employee_count?: number;
  location?: string;
}

export async function enrichCompany(domain: string): Promise<EnrichedCompany> {
  return companyEnrichFetch<EnrichedCompany>(`/companies/enrich`, {
    method: "POST",
    body: JSON.stringify({ domain }),
  });
}

export async function findSimilarCompanies(
  domains: string[],
  limit = 300
): Promise<SimilarCompany[]> {
  return companyEnrichFetch<SimilarCompany[]>(`/companies/similar`, {
    method: "POST",
    body: JSON.stringify({ domains, limit }),
  });
}

export function synthesizeCriteriaFromCompanies(
  companies: EnrichedCompany[]
): IcpCriteria {
  const industries = [
    ...new Set(companies.map((c) => c.industry).filter(Boolean) as string[]),
  ];
  const locations = [
    ...new Set(companies.map((c) => c.location).filter(Boolean) as string[]),
  ];
  const techs = [
    ...new Set(companies.flatMap((c) => c.technologies ?? [])),
  ];
  const employeeCounts = companies
    .map((c) => c.employee_count)
    .filter((n): n is number => n != null);
  const revenues = companies
    .map((c) => c.revenue)
    .filter((n): n is number => n != null);

  return {
    industries,
    locations,
    technographics: techs.slice(0, 10),
    employeeRange:
      employeeCounts.length > 0
        ? {
            min: Math.min(...employeeCounts),
            max: Math.max(...employeeCounts),
          }
        : undefined,
    revenueRange:
      revenues.length > 0
        ? { min: Math.min(...revenues), max: Math.max(...revenues) }
        : undefined,
    growthSignals: [],
    summary: `Target companies in ${industries.slice(0, 3).join(", ") || "similar industries"} with ${employeeCounts.length ? `${Math.min(...employeeCounts)}-${Math.max(...employeeCounts)} employees` : "specify employee profile'}.`,
  };
}

export async function mockEnrichCompany(domain: string): Promise<EnrichedCompany> {
  await new Promise((r) => setTimeout(r, 200));
  const name = domain.replace(/\.(com|co|io|id)$/, "").replace(/\./g, " ");
  return {
    domain,
    name: name.charAt(0).toUpperCase() + name.slice(1),
    industry: ["Fashion", "Technology", "FMCG", "Automotive"][Math.floor(Math.random() * 4)],
    employee_count: 50 + Math.floor(Math.random() * 500),
    revenue: 1000000 + Math.floor(Math.random() * 50000000),
    location: ["Jakarta", "Singapore", "Tokyo", "Sydney"][Math.floor(Math.random() * 4)],
    technologies: ["Shopify Plus", "Google Analytics", "HubSpot"].slice(0, 1 + Math.floor(Math.random() * 3)),
  };
}

export async function mockSimilarCompanies(
  domains: string[],
  limit = 50
): Promise<SimilarCompany[]> {
  await new Promise((r) => setTimeout(r, 500));
  const results: SimilarCompany[] = [];
  for (let i = 0; i < Math.min(limit, 50); i++) {
    const base = domains[i % domains.length] ?? "example.com";
    const slug = base.split(".")[0];
    results.push({
      domain: `${slug}-lookalike-${i + 1}.com`,
      name: `${slug.charAt(0).toUpperCase()}${slug.slice(1)} Lookalike ${i + 1}`,
      similarity_score: 0.95 - i * 0.01,
      industry: ["Fashion", "Technology", "FMCG"][i % 3],
      employee_count: 100 + i * 10,
      location: ["Jakarta", "Singapore", "Tokyo"][i % 3],
    });
  }
  return results;
}

export function isCompanyEnrichConfigured(): boolean {
  return !!process.env.COMPANYENRICH_API_KEY;
}

export async function enrichCompanySafe(domain: string): Promise<EnrichedCompany> {
  if (isCompanyEnrichConfigured()) {
    return enrichCompany(domain);
  }
  return mockEnrichCompany(domain);
}

export async function findSimilarCompaniesSafe(
  domains: string[],
  limit = 300
): Promise<SimilarCompany[]> {
  if (isCompanyEnrichConfigured()) {
    return findSimilarCompanies(domains, limit);
  }
  return mockSimilarCompanies(domains, limit);
}
