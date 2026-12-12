// Supabase Edge Function: send-whatsapp-otp
// Sends a 6-digit sign-up or password-reset code over WhatsApp.
//
// Required secrets:
//   WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID
//   WHATSAPP_OTP_PEPPER (random string, at least 32 characters)
//
// verify_jwt is disabled in config.toml because this function validates the
// user's JWT itself, keeping every error in the app's JSON shape.

import { createClient } from 'npm:@supabase/supabase-js@2'
import {
  generateOtp,
  hashOtp,
  isValidPhone,
  normalizePhone,
} from '../_shared/security.ts'
import {
  isWhatsAppConfigured,
  sendWhatsAppOtp,
} from '../_shared/whatsapp.ts'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? ''
const SERVICE_ROLE_KEY =
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ??
  Deno.env.get('SUPABASE_SECRET_KEY') ??
  ''
const OTP_PEPPER = Deno.env.get('WHATSAPP_OTP_PEPPER') ?? ''

const SIGNUP = 'signup'
const RESET = 'reset'
type Purpose = typeof SIGNUP | typeof RESET

const OTP_TTL_SECONDS = 10 * 60
const RESEND_SECONDS = 60
const MAX_PER_HOUR = 5

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }
  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed.' }, 405)
  }
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY || !OTP_PEPPER) {
    return json({ error: 'Phone verification is not configured.' }, 500)
  }
  if (!isWhatsAppConfigured()) {
    return json({ error: 'WhatsApp is not configured yet.' }, 500)
  }

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return json({ error: 'Invalid request.' }, 400)
  }

  const purpose: Purpose | null =
    body.purpose === RESET
      ? RESET
      : body.purpose === SIGNUP
        ? SIGNUP
        : null
  if (!purpose) {
    return json({ error: 'Invalid verification purpose.' }, 400)
  }
  const isSignup = purpose === SIGNUP

  const phone = normalizePhone(body.phone)
  if (!isValidPhone(phone)) {
    return json({ error: 'Enter a valid phone number.' }, 400)
  }

  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  // Sign-up codes are only for the signed-in account. Password-reset codes are
  // requested while signed out and are sent only to a number already on file.
  let authUserId = ''
  if (isSignup) {
    const authHeader = req.headers.get('Authorization') ?? ''
    const token = authHeader.startsWith('Bearer ')
      ? authHeader.slice('Bearer '.length)
      : ''
    if (!token) {
      return json({ error: 'Sign in again to confirm your phone.' }, 401)
    }

    const { data: authData, error: authError } =
      await admin.auth.getUser(token)
    if (authError || !authData.user) {
      return json({ error: 'Sign in again to confirm your phone.' }, 401)
    }
    authUserId = authData.user.id
  }

  const { data: profile, error: profileError } = await admin
    .from('profiles')
    .select('id, phone_verified_at')
    .eq('phone', phone)
    .maybeSingle()

  if (profileError) {
    console.error('Phone lookup failed', profileError)
    return json({ error: 'Phone verification is not available right now.' }, 500)
  }

  if (isSignup) {
    if (!profile || profile.id !== authUserId) {
      return json(
        { error: 'No account is linked to that phone number.' },
        400,
      )
    }
    if (profile.phone_verified_at) {
      return json({ ok: true, alreadyVerified: true })
    }
  } else if (!profile) {
    // Do not reveal whether a phone number has an account. The customer never
    // receives a code, so nothing can be reset without the real number.
    return json({
      ok: true,
      expiresIn: OTP_TTL_SECONDS,
      resendIn: RESEND_SECONDS,
    })
  }

  const now = Date.now()
  const countCodesSince = (since: number) =>
    admin
      .from('phone_verification_codes')
      .select('id', { count: 'exact', head: true })
      .eq('phone', phone)
      .eq('purpose', purpose)
      .gte('created_at', new Date(since).toISOString())

  const { count: recentCount, error: recentError } = await countCodesSince(
    now - RESEND_SECONDS * 1000,
  )
  if (recentError) {
    console.error('OTP rate-limit lookup failed', recentError)
    return json({ error: 'Phone verification is not available right now.' }, 500)
  }
  if ((recentCount ?? 0) > 0) {
    return json(
      {
        error: 'Please wait a minute before requesting another code.',
        retryAfter: RESEND_SECONDS,
      },
      429,
    )
  }

  const { count: hourlyCount, error: hourlyError } = await countCodesSince(
    now - 60 * 60 * 1000,
  )
  if (hourlyError) {
    console.error('OTP hourly-limit lookup failed', hourlyError)
    return json({ error: 'Phone verification is not available right now.' }, 500)
  }
  if ((hourlyCount ?? 0) >= MAX_PER_HOUR) {
    return json(
      { error: 'Too many codes requested. Try again in an hour.' },
      429,
    )
  }

  const code = generateOtp()
  const codeHash = await hashOtp(OTP_PEPPER, phone, code)
  const { data: inserted, error: insertError } = await admin
    .from('phone_verification_codes')
    .insert({
      phone,
      purpose,
      code_hash: codeHash,
      expires_at: new Date(now + OTP_TTL_SECONDS * 1000).toISOString(),
    })
    .select('id')
    .single()

  if (insertError || !inserted) {
    console.error('OTP insert failed', insertError)
    return json({ error: 'Phone verification is not available right now.' }, 500)
  }

  try {
    await sendWhatsAppOtp(phone, code)
  } catch (error) {
    console.error('WhatsApp OTP delivery failed', error)
    // Remove the reserved row so the customer can retry immediately.
    await admin.from('phone_verification_codes').delete().eq('id', inserted.id)
    return json(
      {
        error:
          'We could not send the WhatsApp code. Check the number and try again.',
      },
      502,
    )
  }

  // A newer code supersedes any older, still-valid codes for this number.
  const { error: supersedeError } = await admin
    .from('phone_verification_codes')
    .update({ consumed_at: new Date().toISOString() })
    .eq('phone', phone)
    .eq('purpose', purpose)
    .is('consumed_at', null)
    .neq('id', inserted.id)

  if (supersedeError) {
    console.error('Could not retire older OTP codes', supersedeError)
  }

  return json({
    ok: true,
    expiresIn: OTP_TTL_SECONDS,
    resendIn: RESEND_SECONDS,
  })
})
