/**
 * Seed demo data for ICP Targeter
 * Requires SUPABASE_SERVICE_ROLE_KEY and NEXT_PUBLIC_SUPABASE_URL in .env.local
 *
 * Usage: npm run db:seed
 */
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const supabase = createClient(url, serviceKey);

const demoCompanies = [
  { name: "EcoWear Studio", domain: "ecowearstudio.com", industry: "Sustainable Fashion", employee_count: 120, location: "Jakarta", icp_score: 92, enrichment_status: "manual" },
  { name: "TechFlow Digital", domain: "techflow.io", industry: "Technology", employee_count: 250, location: "Singapore", icp_score: 88, enrichment_status: "manual" },
  { name: "GreenDrive Motors", domain: "greendrive.com", industry: "Automotive", employee_count: 800, location: "Tokyo", icp_score: 85, enrichment_status: "manual" },
  { name: "PureLife FMCG", domain: "purelife.co.id", industry: "FMCG", employee_count: 450, location: "Jakarta", icp_score: 78, enrichment_status: "manual" },
  { name: "LuxeBrand Group", domain: "luxebrand.com", industry: "Luxury Retail", employee_count: 180, location: "Sydney", icp_score: 90, enrichment_status: "manual" },
];

async function seed() {
  console.log("Seeding demo companies...");

  const { data: companies, error: companyError } = await supabase
    .schema("crm")
    .from("companies")
    .insert(demoCompanies)
    .select();

  if (companyError) {
    console.error("Company seed error:", companyError.message);
    process.exit(1);
  }

  console.log(`Created ${companies?.length} companies`);

  const contacts = [];
  for (const company of companies ?? []) {
    contacts.push({
      company_id: company.id,
      full_name: `Alex ${company.name.split(" ")[0]}`,
      title: "Chief Marketing Officer",
      email: `alex@${company.domain}`,
      linkedin_url: `https://linkedin.com/in/alex-${company.domain?.split(".")[0]}`,
    });
  }

  const { error: contactError } = await supabase.schema("crm").from("contacts").insert(contacts);
  if (contactError) {
    console.error("Contact seed error:", contactError.message);
  } else {
    console.log(`Created ${contacts.length} contacts`);
  }

  const deals = (companies ?? []).slice(0, 4).map((company, i) => ({
    name: `Campaign opportunity — ${company.name}`,
    company_id: company.id,
    amount: [50000000, 120000000, 80000000, 35000000][i],
    stage: ["lead", "discovery", "proposal", "negotiation"][i],
    notes: "Demo deal for pipeline testing",
  }));

  const { error: dealError } = await supabase.schema("crm").from("deals").insert(deals);
  if (dealError) {
    console.error("Deal seed error:", dealError.message);
  } else {
    console.log(`Created ${deals.length} deals`);
  }

  console.log("Seed complete!");
}

seed().catch(console.error);
