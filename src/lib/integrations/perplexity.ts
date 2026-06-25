import type { Citation, SearchResult } from "@/types/database";

const BASE_URL = "https://api.perplexity.ai/chat/completions";

function getApiKey(): string {
  const key = process.env.PERPLEXITY_API_KEY;
  if (!key) throw new Error("PERPLEXITY_API_KEY is not configured");
  return key;
}

export interface OutlookRequest {
  industry: string;
  region?: string;
  focusAreas?: string[];
}

export interface OutlookResponse {
  narrative: string;
  citations: Citation[];
  searchResults: SearchResult[];
}

function buildPrompt({ industry, region, focusAreas }: OutlookRequest): string {
  const regionText = region ? ` in ${region}` : "";
  const focusText =
    focusAreas && focusAreas.length > 0
      ? ` Focus on: ${focusAreas.join(", ")}.`
      : "";

  return `Compile deep strategic marketing intelligence on brand and marketing challenges in the ${industry} industry${regionText} as of late 2025/early 2026.${focusText}

Include:
1. Key market trends and macroeconomic factors
2. Competitive landscape — strengths and weaknesses of 3 dominant players
3. Consumer sentiment and adoption barriers
4. Actionable insights for a creative agency pitching to C-suite executives

Format the response in clear markdown with headers. Cite authoritative sources.`;
}

export async function generateMarketOutlook(
  request: OutlookRequest
): Promise<OutlookResponse> {
  const res = await fetch(BASE_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${getApiKey()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "sonar-pro",
      messages: [
        {
          role: "system",
          content:
            "You are a senior strategy consultant producing executive-grade marketing intelligence reports for creative agencies.",
        },
        { role: "user", content: buildPrompt(request) },
      ],
      temperature: 0.2,
      return_citations: true,
      search_recency_filter: "month",
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Perplexity API error ${res.status}: ${text}`);
  }

  const data = await res.json();
  const narrative: string = data.choices?.[0]?.message?.content ?? "";
  const citations: Citation[] = (data.citations ?? []).map(
    (url: string, i: number) => ({ url, title: `Source ${i + 1}` })
  );
  const searchResults: SearchResult[] = (data.search_results ?? []).map(
    (r: { title?: string; url?: string; snippet?: string }) => ({
      title: r.title ?? "",
      url: r.url ?? "",
      snippet: r.snippet,
    })
  );

  return { narrative, citations, searchResults };
}

export async function* streamMarketOutlook(
  request: OutlookRequest
): AsyncGenerator<string> {
  const res = await fetch(BASE_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${getApiKey()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "sonar-pro",
      messages: [
        {
          role: "system",
          content:
            "You are a senior strategy consultant producing executive-grade marketing intelligence reports.",
        },
        { role: "user", content: buildPrompt(request) },
      ],
      stream: true,
      temperature: 0.2,
      return_citations: true,
    }),
  });

  if (!res.ok) {
    throw new Error(`Perplexity stream error ${res.status}`);
  }

  const reader = res.body?.getReader();
  if (!reader) throw new Error("No response body");

  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      if (!line.startsWith("data: ")) continue;
      const payload = line.slice(6).trim();
      if (payload === "[DONE]") return;
      try {
        const parsed = JSON.parse(payload);
        const content = parsed.choices?.[0]?.delta?.content;
        if (content) yield content;
      } catch {
        // skip malformed chunks
      }
    }
  }
}

export async function mockMarketOutlook(
  request: OutlookRequest
): Promise<OutlookResponse> {
  await new Promise((r) => setTimeout(r, 800));
  const region = request.region ?? "global markets";
  return {
    narrative: `# Marketing Outlook: ${request.industry} (${region})

## Executive Summary
The ${request.industry} sector is undergoing significant transformation driven by digital adoption, sustainability mandates, and shifting consumer expectations.

## Key Trends
- **Digital-first engagement**: Brands investing 40% more in omnichannel experiences
- **Purpose-driven marketing**: 67% of consumers prefer brands with clear sustainability narratives
- **AI-powered personalization**: Early adopters seeing 2.3x engagement lift

## Competitive Landscape
1. **Market Leader A** — Strong brand equity but slow digital innovation
2. **Challenger B** — Aggressive DTC strategy, weak B2B presence
3. **Emerging Player C** — Niche positioning, high growth in ${region}

## Consumer Sentiment
Adoption barriers include price sensitivity and trust deficits. Creative agencies can win by demonstrating measurable ROI and authentic storytelling.

## Recommendations for Agency Pitch
- Lead with data-backed case studies from adjacent industries
- Propose pilot campaigns with clear KPI frameworks
- Address C-suite concerns around brand safety and compliance`,
    citations: [
      { url: "https://example.com/industry-report-2026", title: "Industry Report 2026" },
      { url: "https://example.com/consumer-trends", title: "Consumer Trends Analysis" },
    ],
    searchResults: [
      {
        title: `${request.industry} Market Analysis 2026`,
        url: "https://example.com/market-analysis",
        snippet: "Comprehensive overview of market dynamics...",
      },
    ],
  };
}

export function isPerplexityConfigured(): boolean {
  return !!process.env.PERPLEXITY_API_KEY;
}

export async function generateMarketOutlookSafe(
  request: OutlookRequest
): Promise<OutlookResponse> {
  if (isPerplexityConfigured()) {
    return generateMarketOutlook(request);
  }
  return mockMarketOutlook(request);
}
