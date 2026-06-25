import { retryWithBackoff } from "@/lib/utils";

const BASE_URL = "https://api.apollo.io/v1";

function getApiKey(): string {
  const key = process.env.APOLLO_API_KEY;
  if (!key) throw new Error("APOLLO_API_KEY is not configured");
  return key;
}

async function apolloFetch<T>(
  path: string,
  body: Record<string, unknown>
): Promise<T> {
  return retryWithBackoff(async () => {
    const res = await fetch(`${BASE_URL}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-cache",
        "X-Api-Key": getApiKey(),
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Apollo API error ${res.status}: ${text}`);
    }

    return res.json() as Promise<T>;
  });
}

export interface ApolloPerson {
  id?: string;
  first_name?: string;
  last_name?: string;
  name?: string;
  title?: string;
  email?: string;
  linkedin_url?: string;
  organization_name?: string;
}

export interface ApolloSearchResponse {
  people?: ApolloPerson[];
  pagination?: { total_entries?: number };
}

const DECISION_MAKER_TITLES = [
  "Chief Marketing Officer",
  "CMO",
  "Brand Director",
  "Marketing Director",
  "Head of Marketing",
  "Creative Director",
  "VP Marketing",
];

export async function searchPeopleByDomain(
  domain: string,
  titles: string[] = DECISION_MAKER_TITLES
): Promise<ApolloPerson[]> {
  const data = await apolloFetch<ApolloSearchResponse>("/mixed_people/search", {
    q_organization_domains: domain,
    person_titles: titles,
    page: 1,
    per_page: 5,
  });
  return data.people ?? [];
}

export async function searchOrganizations(params: {
  industries?: string[];
  employeeRanges?: string[];
  locations?: string[];
  page?: number;
  perPage?: number;
}) {
  return apolloFetch<{ organizations?: unknown[] }>("/organizations/search", {
    organization_industries: params.industries,
    organization_num_employees_ranges: params.employeeRanges,
    organization_locations: params.locations,
    page: params.page ?? 1,
    per_page: params.perPage ?? 25,
  });
}

export async function mockSearchPeople(domain: string): Promise<ApolloPerson[]> {
  await new Promise((r) => setTimeout(r, 150));
  const company = domain.split(".")[0];
  return [
    {
      name: `Alex ${company.charAt(0).toUpperCase()}${company.slice(1)}`,
      title: "Chief Marketing Officer",
      email: `alex@${domain}`,
      linkedin_url: `https://linkedin.com/in/alex-${company}`,
      organization_name: company,
    },
    {
      name: `Sarah Brand`,
      title: "Brand Director",
      email: `sarah@${domain}`,
      linkedin_url: `https://linkedin.com/in/sarah-brand-${company}`,
      organization_name: company,
    },
  ];
}

export function isApolloConfigured(): boolean {
  return !!process.env.APOLLO_API_KEY;
}

export async function searchPeopleByDomainSafe(
  domain: string,
  titles?: string[]
): Promise<ApolloPerson[]> {
  if (isApolloConfigured()) {
    return searchPeopleByDomain(domain, titles);
  }
  return mockSearchPeople(domain);
}
