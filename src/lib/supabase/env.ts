const PLACEHOLDER_MARKERS = [
  "placeholder",
  "your-project",
  "your-anon-key",
  "your-service-role-key",
  "xxxxx",
];

export interface SupabaseEnvStatus {
  valid: boolean;
  errors: string[];
  url?: string;
}

function isPlaceholder(value: string | undefined): boolean {
  if (!value?.trim()) return true;
  const lower = value.toLowerCase();
  return PLACEHOLDER_MARKERS.some((marker) => lower.includes(marker));
}

export function getSupabaseEnvStatus(): SupabaseEnvStatus {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const errors: string[] = [];

  if (!url?.trim()) {
    errors.push("NEXT_PUBLIC_SUPABASE_URL is missing.");
  } else if (isPlaceholder(url)) {
    errors.push("NEXT_PUBLIC_SUPABASE_URL still uses a placeholder value.");
  } else {
    try {
      const parsed = new URL(url);
      if (!parsed.hostname.endsWith(".supabase.co")) {
        errors.push("NEXT_PUBLIC_SUPABASE_URL must be a *.supabase.co project URL.");
      }
    } catch {
      errors.push("NEXT_PUBLIC_SUPABASE_URL is not a valid URL.");
    }
  }

  if (!anonKey?.trim()) {
    errors.push("NEXT_PUBLIC_SUPABASE_ANON_KEY is missing.");
  } else if (isPlaceholder(anonKey)) {
    errors.push("NEXT_PUBLIC_SUPABASE_ANON_KEY still uses a placeholder value.");
  } else if (!anonKey.startsWith("eyJ")) {
    errors.push("NEXT_PUBLIC_SUPABASE_ANON_KEY does not look like a valid JWT.");
  }

  if (!serviceKey?.trim() || isPlaceholder(serviceKey)) {
    errors.push("SUPABASE_SERVICE_ROLE_KEY is missing or placeholder (needed for seed/verify).");
  }

  return {
    valid: errors.length === 0,
    errors,
    url,
  };
}

export function assertSupabaseEnv(): void {
  const status = getSupabaseEnvStatus();
  const blocking = status.errors.filter(
    (e) => !e.includes("SUPABASE_SERVICE_ROLE_KEY")
  );
  if (blocking.length > 0) {
    throw new Error(
      `Supabase is not configured: ${blocking.join(" ")} Update .env.local with credentials from https://supabase.com/dashboard/project/_/settings/api`
    );
  }
}

export function formatFetchError(error: unknown): string {
  if (error instanceof TypeError && /fetch failed|Failed to fetch|ENOTFOUND|getaddrinfo/i.test(error.message)) {
    return "Cannot reach Supabase. Check NEXT_PUBLIC_SUPABASE_URL in .env.local — placeholder values cause this error.";
  }
  if (error instanceof Error) return error.message;
  return "An unexpected error occurred.";
}
