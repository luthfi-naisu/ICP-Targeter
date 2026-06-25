import { getSupabaseEnvStatus } from "@/lib/supabase/env";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  const envStatus = getSupabaseEnvStatus();

  return (
    <LoginForm
      configErrors={envStatus.valid ? [] : envStatus.errors.filter(
        (e) => !e.includes("SUPABASE_SERVICE_ROLE_KEY")
      )}
    />
  );
}
