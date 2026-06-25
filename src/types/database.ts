export type DealStage =
  | "lead"
  | "discovery"
  | "proposal"
  | "negotiation"
  | "won"
  | "lost";

export type EnrichmentStatus = "pending" | "enriched" | "failed" | "manual";

export type LookalikeStatus = "pending" | "running" | "completed" | "failed";

export type OutreachStatus = "draft" | "sent" | "archived";

export type UserRole = "admin" | "bd_manager" | "viewer";

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  role: UserRole;
  created_at: string;
}

export interface Company {
  id: string;
  name: string;
  domain: string | null;
  industry: string | null;
  employee_count: number | null;
  revenue_estimate: number | null;
  location: string | null;
  growth_metrics: Record<string, unknown>;
  technographics: Record<string, unknown>;
  icp_score: number;
  enrichment_source: string | null;
  enrichment_status: EnrichmentStatus;
  lookalike_run_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Contact {
  id: string;
  company_id: string;
  full_name: string;
  title: string | null;
  email: string | null;
  linkedin_url: string | null;
  activity_log: unknown[];
  created_at: string;
  updated_at: string;
}

export interface Deal {
  id: string;
  name: string;
  company_id: string;
  contact_id: string | null;
  amount: number | null;
  stage: DealStage;
  close_date: string | null;
  owner_id: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  company?: Company;
  contact?: Contact;
}

export interface IcpProfile {
  id: string;
  name: string;
  source_company_ids: string[];
  synthesized_criteria: IcpCriteria;
  created_by: string | null;
  created_at: string;
}

export interface IcpCriteria {
  industries?: string[];
  employeeRange?: { min: number; max: number };
  revenueRange?: { min: number; max: number };
  locations?: string[];
  technographics?: string[];
  growthSignals?: string[];
  summary?: string;
}

export interface LookalikeRun {
  id: string;
  icp_profile_id: string;
  status: LookalikeStatus;
  total_found: number;
  api_metadata: Record<string, unknown>;
  error_message: string | null;
  created_by: string | null;
  created_at: string;
  completed_at: string | null;
  icp_profile?: IcpProfile;
}

export interface EmailSequenceDraft {
  day: number;
  bodyContent: string;
  callToAction: string;
}

export interface OutreachCampaign {
  id: string;
  deal_id: string | null;
  contact_id: string | null;
  company_id: string | null;
  subject_line: string | null;
  executive_summary: string | null;
  pain_points: string[];
  creative_angle: string | null;
  email_sequence: EmailSequenceDraft[];
  market_outlook_id: string | null;
  status: OutreachStatus;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  deal?: Deal;
  contact?: Contact;
  company?: Company;
}

export interface MarketOutlook {
  id: string;
  industry: string;
  region: string | null;
  focus_areas: string[];
  query_prompt: string;
  narrative: string | null;
  citations: Citation[];
  search_results: SearchResult[];
  created_by: string | null;
  created_at: string;
}

export interface Citation {
  url: string;
  title?: string;
}

export interface SearchResult {
  title: string;
  url: string;
  snippet?: string;
}

export const DEAL_STAGES: DealStage[] = [
  "lead",
  "discovery",
  "proposal",
  "negotiation",
  "won",
  "lost",
];

export const DEAL_STAGE_LABELS: Record<DealStage, string> = {
  lead: "Lead",
  discovery: "Discovery",
  proposal: "Proposal",
  negotiation: "Negotiation",
  won: "Won",
  lost: "Lost",
};

export const DEAL_STAGE_COLORS: Record<DealStage, string> = {
  lead: "bg-slate-100 text-slate-700",
  discovery: "bg-blue-100 text-blue-700",
  proposal: "bg-amber-100 text-amber-700",
  negotiation: "bg-purple-100 text-purple-700",
  won: "bg-green-100 text-green-700",
  lost: "bg-red-100 text-red-700",
};
