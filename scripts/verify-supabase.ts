/**
 * Verify Supabase connectivity and CRM migration status.
 * Usage: npm run verify:supabase
 */
import { createClient } from "@supabase/supabase-js";

function loadEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || url.includes("placeholder")) {
    console.error("❌ NEXT_PUBLIC_SUPABASE_URL is missing or still a placeholder.");
    console.error("   Get it from: Supabase Dashboard → Project Settings → API");
    process.exit(1);
  }

  if (!anonKey || anonKey.includes("placeholder")) {
    console.error("❌ NEXT_PUBLIC_SUPABASE_ANON_KEY is missing or still a placeholder.");
    process.exit(1);
  }

  return { url, anonKey, serviceKey };
}

async function main() {
  const { url, anonKey, serviceKey } = loadEnv();
  console.log(`Checking Supabase at ${url}...\n`);

  // 1. Auth health
  try {
    const res = await fetch(`${url}/auth/v1/health`, {
      headers: { apikey: anonKey },
    });
    if (!res.ok) {
      console.error(`❌ Auth health check failed: HTTP ${res.status}`);
      process.exit(1);
    }
    console.log("✅ Auth API reachable");
  } catch (err) {
    console.error("❌ Cannot reach Supabase Auth:", err instanceof Error ? err.message : err);
    process.exit(1);
  }

  if (!serviceKey || serviceKey.includes("placeholder")) {
    console.warn("⚠️  SUPABASE_SERVICE_ROLE_KEY not set — skipping migration check");
    console.log("\n✅ Basic connectivity OK. Add service role key to verify migrations.");
    return;
  }

  const admin = createClient(url, serviceKey);

  // 2. CRM schema / migration check
  const checks = [
    { table: "profiles", label: "crm.profiles" },
    { table: "companies", label: "crm.companies" },
    { table: "deals", label: "crm.deals" },
  ];

  let migrationOk = true;
  for (const { table, label } of checks) {
    const { error } = await admin.schema("crm").from(table).select("id").limit(1);
    if (error) {
      console.error(`❌ ${label}: ${error.message}`);
      migrationOk = false;
    } else {
      console.log(`✅ ${label} exists`);
    }
  }

  if (!migrationOk) {
    console.error("\n❌ CRM migration not applied.");
    console.error("   Run supabase/migrations/001_crm_schema.sql in Supabase SQL Editor.");
    process.exit(1);
  }

  console.log("\n✅ Supabase configured and CRM migration verified.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
