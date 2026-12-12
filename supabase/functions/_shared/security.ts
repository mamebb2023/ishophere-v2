// Shared helpers for the WhatsApp phone-verification Edge Functions.
// Standard Web Crypto only: it runs in Deno and in the browser.

export const PHONE_PATTERN = /^\+[1-9]\d{6,14}$/

export function normalizePhone(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

export function isValidPhone(value: string): boolean {
  return PHONE_PATTERN.test(value)
}

export function generateOtp(): string {
  const value = crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000
  return value.toString().padStart(6, '0')
}

export async function hmacSha256Hex(
  secret: string,
  payload: string,
): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const signature = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(payload),
  )
  return Array.from(new Uint8Array(signature))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

/** Constant-time string comparison for hashes and signatures. */
export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let index = 0; index < a.length; index += 1) {
    diff |= a.charCodeAt(index) ^ b.charCodeAt(index)
  }
  return diff === 0
}

export async function hashOtp(
  pepper: string,
  phone: string,
  code: string,
): Promise<string> {
  // The phone number is part of the payload so a hash cannot be replayed for
  // another number if the table is ever exposed.
  return hmacSha256Hex(pepper, `${phone}:${code}`)
}
