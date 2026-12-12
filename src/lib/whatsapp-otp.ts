import { supabase } from "@/lib/supabase";

const SEND_FALLBACK = "We couldn't send the WhatsApp code. Try again.";
const VERIFY_FALLBACK = "We couldn't confirm that code. Try again.";

async function functionErrorMessage(
  error: unknown,
  fallback: string,
): Promise<string> {
  const context = (error as { context?: Response } | null)?.context;
  if (!context || typeof context.json !== "function") return fallback;

  try {
    const payload = (await context.json()) as { error?: unknown };
    return typeof payload?.error === "string" ? payload.error : fallback;
  } catch {
    return fallback;
  }
}

function payloadError(data: unknown): string | null {
  if (!data || typeof data !== "object") return null;
  const error = (data as { error?: unknown }).error;
  return typeof error === "string" ? error : null;
}

export interface SendPhoneCodeResult {
  alreadyVerified: boolean;
}

/** Sends a 6-digit sign-up confirmation code to a phone number over WhatsApp. */
export async function sendPhoneVerificationCode(
  phone: string,
): Promise<SendPhoneCodeResult> {
  const { data, error } = await supabase.functions.invoke("send-whatsapp-otp", {
    body: { phone, purpose: "signup" },
  });

  if (error) throw new Error(await functionErrorMessage(error, SEND_FALLBACK));

  const message = payloadError(data);
  if (message) throw new Error(message);

  return {
    alreadyVerified:
      (data as { alreadyVerified?: unknown } | null)?.alreadyVerified === true,
  };
}

/** Confirms the code and marks the phone number as verified. */
export async function verifyPhoneCode(
  phone: string,
  code: string,
): Promise<void> {
  const { data, error } = await supabase.functions.invoke(
    "verify-whatsapp-otp",
    { body: { phone, code, purpose: "signup" } },
  );

  if (error)
    throw new Error(await functionErrorMessage(error, VERIFY_FALLBACK));

  const message = payloadError(data);
  if (message) throw new Error(message);
}

/** Requests a password-reset code on WhatsApp for the phone on the account. */
export async function sendPasswordResetCode(phone: string): Promise<void> {
  const { data, error } = await supabase.functions.invoke("send-whatsapp-otp", {
    body: { phone, purpose: "reset" },
  });

  if (error) throw new Error(await functionErrorMessage(error, SEND_FALLBACK));

  const message = payloadError(data);
  if (message) throw new Error(message);
}

/** Confirms the reset code and replaces the account password. */
export async function resetPasswordWithCode(
  phone: string,
  code: string,
  newPassword: string,
): Promise<void> {
  const { data, error } = await supabase.functions.invoke(
    "verify-whatsapp-otp",
    { body: { phone, code, purpose: "reset", newPassword } },
  );

  if (error)
    throw new Error(await functionErrorMessage(error, VERIFY_FALLBACK));

  const message = payloadError(data);
  if (message) throw new Error(message);
}
