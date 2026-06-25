import { anthropic } from "@ai-sdk/anthropic";
import { openai } from "@ai-sdk/openai";

export function getOutreachModel() {
  if (process.env.ANTHROPIC_API_KEY) {
    return anthropic("claude-sonnet-4-20250514");
  }
  if (process.env.OPENAI_API_KEY) {
    return openai("gpt-4o");
  }
  throw new Error("No AI API key configured (ANTHROPIC_API_KEY or OPENAI_API_KEY)");
}

export function getIcpSynthesisModel() {
  if (process.env.ANTHROPIC_API_KEY) {
    return anthropic("claude-sonnet-4-20250514");
  }
  if (process.env.OPENAI_API_KEY) {
    return openai("gpt-4o");
  }
  throw new Error("No AI API key configured");
}

export const OUTREACH_SYSTEM_PROMPT = `You are an expert B2B creative agency business development strategist.
Your role is to craft hyper-personalized outreach campaigns for creative agencies targeting high-value B2B prospects.

Guidelines:
- Reference specific pain points from the prospect's industry and company data
- Propose a unique creative angle that differentiates the agency
- Write email sequences that feel human, not templated
- Each email should have a clear, low-friction call to action
- Subject lines must be under 75 characters and compelling
- Email sequence should span days 1, 3, and 7 with escalating value`;

export const ICP_SYNTHESIS_SYSTEM_PROMPT = `You are a B2B data analyst specializing in Ideal Customer Profile (ICP) synthesis for creative agencies.
Analyze the provided successful client profiles and extract dominant patterns to define lookalike targeting criteria.
Be specific about industries, company size, geography, technology stack, and growth signals.`;
