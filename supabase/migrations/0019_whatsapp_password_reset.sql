-- Allow the same WhatsApp OTP infrastructure to confirm password resets.
-- Migration 0018 was restricted to sign-up codes.

alter table public.phone_verification_codes
  drop constraint if exists phone_verification_codes_purpose;

alter table public.phone_verification_codes
  add constraint phone_verification_codes_purpose check (
    purpose in ('signup', 'reset')
  );
