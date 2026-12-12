// Supabase Edge Function: verify-whatsapp-otp
// Checks a sign-up code (and verifies the phone) or a password-reset code (and
// replaces the account password).
//
// Required secrets:
//   WHATSAPP_OTP_PEPPER (must match send-whatsapp-otp)

import { createClient } from 'npm:@supabase/supabase-js@2'
import {
  hashOtp,
  isValidPhone,
  normalizePhone,
  timingSafeEqual,
} from '../_shared/security.ts'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? ''
const SERVICE_ROLE_KEY =
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ??
  Deno.env.get('SUPABASE_SECRET_KEY') ??
  ''
const OTP_PEPPER = Deno.env.get('WHATSAPP_OTP_PEPPER') ?? ''

const SIGNUP = 'signup'
const RESET = 'reset'
type Purpose = typeof SIGNUP | typeof RESET
const MAX_ATTEMPTS = 5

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

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return json({ error: 'Invalid request.' }, 400)
  }

  const phone = normalizePhone(body.phone)
  const code =
    typeof body.code === 'string' ? body.code.replace(/\D/g, '') : ''
  const purpose: Purpose | null =
    body.purpose === RESET
      ? RESET
      : body.purpose === SIGNUP
        ? SIGNUP
        : null
  const newPassword =
    typeof body.newPassword === 'string' ? body.newPassword : ''

  if (!purpose) {
    return json({ error: 'Invalid verification purpose.' }, 400)
  }
  if (!isValidPhone(phone)) {
    return json({ error: 'Enter a valid phone number.' }, 400)
  }
  if (code.length !== 6) {
    return json({ error: 'Enter the 6-digit code.' }, 400)
  }
  if (purpose === RESET && newPassword.length < 6) {
    return json(
      { error: 'Password must be at least 6 characters.' },
      400,
    )
  }

  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  // Sign-up codes belong to the signed-in account. Password-reset codes are
  // checked while signed out and prove ownership of the phone itself.
  let authUserId = ''
  if (purpose === SIGNUP) {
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

    const { data: ownProfile, error: ownProfileError } = await admin
      .from('profiles')
      .select('id')
      .eq('phone', phone)
      .eq('id', authData.user.id)
      .maybeSingle()

    if (ownProfileError) {
      console.error('Phone ownership lookup failed', ownProfileError)
      return json(
        { error: 'Phone verification is not available right now.' },
        500,
      )
    }
    if (!ownProfile) {
      return json(
        { error: 'No account is linked to that phone number.' },
        400,
      )
    }
    authUserId = authData.user.id
  }

  const { data: record, error: lookupError } = await admin
    .from('phone_verification_codes')
    .select('id, code_hash, attempts, expires_at')
    .eq('phone', phone)
    .eq('purpose', purpose)
    .is('consumed_at', null)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (lookupError) {
    console.error('OTP lookup failed', lookupError)
    return json({ error: 'Phone verification is not available right now.' }, 500)
  }
  if (!record) {
    return json({ error: 'That code has expired. Request a new one.' }, 400)
  }

  const now = new Date()
  if (new Date(record.expires_at).getTime() <= now.getTime()) {
    await admin
      .from('phone_verification_codes')
      .update({ consumed_at: now.toISOString() })
      .eq('id', record.id)
    return json({ error: 'That code has expired. Request a new one.' }, 400)
  }

  if (record.attempts >= MAX_ATTEMPTS) {
    await admin
      .from('phone_verification_codes')
      .update({ consumed_at: now.toISOString() })
      .eq('id', record.id)
    return json(
      { error: 'Too many incorrect attempts. Request a new code.' },
      429,
    )
  }

  const expectedHash = await hashOtp(OTP_PEPPER, phone, code)
  if (!timingSafeEqual(expectedHash, record.code_hash)) {
    const attempts = record.attempts + 1
    const { error: attemptError } = await admin
      .from('phone_verification_codes')
      .update({ attempts })
      .eq('id', record.id)
    if (attemptError) {
      console.error('Could not record an OTP attempt', attemptError)
    }

    if (attempts >= MAX_ATTEMPTS) {
      await admin
        .from('phone_verification_codes')
        .update({ consumed_at: now.toISOString() })
        .eq('id', record.id)
      return json(
        { error: 'Too many incorrect attempts. Request a new code.' },
        429,
      )
    }

    return json(
      {
        error: 'That code is incorrect. Try again.',
        attemptsLeft: MAX_ATTEMPTS - attempts,
      },
      400,
    )
  }

  const verifiedAt = now.toISOString()

  if (purpose === SIGNUP) {
    const { data: profile, error: profileError } = await admin
      .from('profiles')
      .update({ phone_verified_at: verifiedAt })
      .eq('id', authUserId)
      .eq('phone', phone)
      .select('id')
      .maybeSingle()

    if (profileError) {
      console.error('Could not mark the phone as verified', profileError)
      return json({ error: 'Could not verify this number. Try again.' }, 500)
    }
    if (!profile) {
      return json(
        { error: 'No account is linked to that phone number.' },
        400,
      )
    }
  } else {
    const { data: profile, error: profileError } = await admin
      .from('profiles')
      .select('id')
      .eq('phone', phone)
      .maybeSingle()

    if (profileError) {
      console.error('Could not find the reset account', profileError)
      return json({ error: 'Could not reset the password. Try again.' }, 500)
    }
    if (!profile) {
      return json({ error: 'That code is invalid or expired.' }, 400)
    }

    const { error: passwordError } = await admin.auth.admin.updateUserById(
      profile.id,
      { password: newPassword },
    )
    if (passwordError) {
      console.error('Could not reset the password', passwordError)
      return json({ error: 'Could not reset the password. Try again.' }, 500)
    }
  }

  const { error: consumeError } = await admin
    .from('phone_verification_codes')
    .update({ consumed_at: verifiedAt })
    .eq('id', record.id)

  if (consumeError) {
    // The phone is verified, so do not fail the request over bookkeeping.
    console.error('Could not consume the OTP code', consumeError)
  }

  return json({ ok: true })
})
