"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { assertSupabaseEnv, formatFetchError } from "@/lib/supabase/env";
import type { DealStage } from "@/types/database";

export async function signIn(email: string, password: string) {
  try {
    assertSupabaseEnv();
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message };
    return { success: true };
  } catch (err) {
    return { error: formatFetchError(err) };
  }
}

export async function signUp(email: string, password: string, fullName: string) {
  try {
    assertSupabaseEnv();
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    });
    if (error) return { error: error.message };
    if (!data.user) return { error: "Sign up failed — no user returned." };
    return { success: true };
  } catch (err) {
    return { error: formatFetchError(err) };
  }
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
}

export async function createCompany(data: {
  name: string;
  domain?: string;
  industry?: string;
  employee_count?: number;
  location?: string;
  icp_score?: number;
}) {
  const supabase = await createClient();
  const { data: company, error } = await supabase
    .schema("crm")
    .from("companies")
    .insert(data)
    .select()
    .single();

  if (error) return { error: error.message };
  revalidatePath("/leads");
  revalidatePath("/");
  return { company };
}

export async function updateCompany(
  id: string,
  data: Partial<{
    name: string;
    domain: string;
    industry: string;
    employee_count: number;
    location: string;
    icp_score: number;
    revenue_estimate: number;
    technographics: Record<string, unknown>;
    growth_metrics: Record<string, unknown>;
  }>
) {
  const supabase = await createClient();
  const { error } = await supabase.schema("crm").from("companies").update(data).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/leads");
  revalidatePath(`/leads/companies/${id}`);
  return { success: true };
}

export async function createContact(data: {
  company_id: string;
  full_name: string;
  title?: string;
  email?: string;
  linkedin_url?: string;
}) {
  const supabase = await createClient();
  const { data: contact, error } = await supabase
    .schema("crm")
    .from("contacts")
    .insert(data)
    .select()
    .single();

  if (error) return { error: error.message };
  revalidatePath("/leads");
  revalidatePath(`/leads/companies/${data.company_id}`);
  return { contact };
}

export async function createDeal(data: {
  name: string;
  company_id: string;
  contact_id?: string;
  amount?: number;
  stage?: DealStage;
  close_date?: string;
  notes?: string;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: deal, error } = await supabase
    .schema("crm")
    .from("deals")
    .insert({ ...data, owner_id: user?.id })
    .select()
    .single();

  if (error) return { error: error.message };
  revalidatePath("/leads");
  revalidatePath("/");
  return { deal };
}

export async function updateDealStage(id: string, stage: DealStage) {
  const supabase = await createClient();
  const { error } = await supabase
    .schema("crm")
    .from("deals")
    .update({ stage })
    .eq("id", id);

  if (error) return { error: error.message };
  revalidatePath("/leads");
  revalidatePath("/");
  return { success: true };
}

export async function updateDeal(
  id: string,
  data: Partial<{
    name: string;
    amount: number;
    stage: DealStage;
    close_date: string;
    notes: string;
    contact_id: string;
  }>
) {
  const supabase = await createClient();
  const { error } = await supabase.schema("crm").from("deals").update(data).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/leads");
  revalidatePath(`/leads/deals/${id}`);
  return { success: true };
}

export async function deleteDeal(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.schema("crm").from("deals").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/leads");
  revalidatePath("/");
  return { success: true };
}
