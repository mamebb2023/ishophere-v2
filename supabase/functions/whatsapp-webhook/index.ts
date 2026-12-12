// Supabase Edge Function: whatsapp-webhook
// Meta calls this URL to verify the webhook and deliver message status events.
//
// Required secrets:
//   WHATSAPP_VERIFY_TOKEN — the same random string entered in Meta's dashboard
//   WHATSAPP_APP_SECRET   — Meta app secret, used to verify X-Hub-Signature-256
//
// The callback URL is:
//   https://<project-ref>.supabase.co/functions/v1/whatsapp-webhook

import { hmacSha256Hex, timingSafeEqual } from '../_shared/security.ts'

const VERIFY_TOKEN = (Deno.env.get('WHATSAPP_VERIFY_TOKEN') ?? '').trim()
const APP_SECRET = (Deno.env.get('WHATSAPP_APP_SECRET') ?? '').trim()

Deno.serve(async (req) => {
  const url = new URL(req.url)

  // Meta's one-time subscription handshake.
  if (req.method === 'GET') {
    const mode = url.searchParams.get('hub.mode')
    const token = url.searchParams.get('hub.verify_token') ?? ''
    const challenge = url.searchParams.get('hub.challenge') ?? ''

    if (
      VERIFY_TOKEN &&
      mode === 'subscribe' &&
      timingSafeEqual(token, VERIFY_TOKEN)
    ) {
      return new Response(challenge, { status: 200 })
    }
    return new Response('Forbidden', { status: 403 })
  }

  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 })
  }
  if (!APP_SECRET) {
    return new Response('Webhook is not configured', { status: 500 })
  }

  const raw = await req.text()
  const signature = req.headers.get('x-hub-signature-256') ?? ''
  const expected = `sha256=${await hmacSha256Hex(APP_SECRET, raw)}`

  if (!timingSafeEqual(signature, expected)) {
    return new Response('Invalid signature', { status: 401 })
  }

  // Delivery/read receipts do not change anything in the app yet. The event is
  // acknowledged here so Meta stops retrying it; the OTP itself was already
  // accepted when the API returned 200.
  try {
    const payload = JSON.parse(raw) as { object?: unknown }
    if (payload.object !== 'whatsapp_business_account') {
      return new Response('Ignored', { status: 200 })
    }
  } catch {
    return new Response('Invalid payload', { status: 400 })
  }

  return new Response('EVENT_RECEIVED', { status: 200 })
})
