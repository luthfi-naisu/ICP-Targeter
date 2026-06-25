import { Resend } from "resend";

function getResend(): Resend {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("RESEND_API_KEY is not configured");
  return new Resend(key);
}

export interface SendEmailParams {
  to: string;
  subject: string;
  html: string;
}

export async function sendEmail({ to, subject, html }: SendEmailParams) {
  const from = process.env.RESEND_FROM_EMAIL ?? "onboarding@resend.dev";
  const resend = getResend();

  const { data, error } = await resend.emails.send({
    from,
    to,
    subject,
    html,
  });

  if (error) {
    throw new Error(`Resend error: ${error.message}`);
  }

  return data;
}

export function buildOutreachEmailHtml(params: {
  subject: string;
  body: string;
  cta: string;
}): string {
  return `
<!DOCTYPE html>
<html>
<body style="font-family: system-ui, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1a1a2e;">
  <div style="white-space: pre-wrap; line-height: 1.6;">${params.body}</div>
  <p style="margin-top: 24px;">
    <a href="#" style="background: #4338ca; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
      ${params.cta}
    </a>
  </p>
</body>
</html>`;
}

export function isResendConfigured(): boolean {
  return !!process.env.RESEND_API_KEY;
}

export async function sendEmailSafe(params: SendEmailParams) {
  if (isResendConfigured()) {
    return sendEmail(params);
  }
  console.log("[Mock Email]", params.to, params.subject);
  return { id: "mock-email-id" };
}
