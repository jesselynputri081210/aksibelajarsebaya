# ABS Email Reminders — setup

## What is already deployed
- Edge Function: `abs-email-reminders` (version 2).
- Registration opt-in fields: `email_reminders_consent`, `email_reminders_consent_at`.
- Every registration has a random unsubscribe token. Opening the email link only displays a confirmation page; the user must press the unsubscribe button.
- Delivery log table: `abs_email_delivery_log`, with RLS enabled and no anon/authenticated access.
- Two active PostgreSQL cron jobs:
  - Wednesday 09:00 Asia/Jakarta (02:00 UTC): `weekly_challenge`.
  - Friday 09:00 Asia/Jakarta (02:00 UTC): `study_reminder`.
- Existing registrations default to no email consent. Only accepted/active registrations with an email and explicit opt-in are eligible.

## Required one-time provider setup
A parent/guardian or authorized project account owner should complete the provider and secret setup. Never paste API keys or service-role keys into GitHub, this repository, screenshots, or ChatGPT.

1. Create/own the Resend account and verify a sender domain that the project is authorized to use.
2. Create a Resend API key with sending permission.
3. In Supabase Dashboard → Edge Functions → Secrets, add:
   - `RESEND_API_KEY`: the Resend API key.
   - `RESEND_FROM_EMAIL`: a sender identity on the verified domain, e.g. `Aksi Belajar Sebaya <noreply@your-verified-domain>` (replace with the actual verified sender).
   - `ABS_SITE_URL`: optional public ABS website URL, used for the email button.
4. In Supabase Dashboard → Vault, add a secret:
   - Name: `ABS_SERVICE_ROLE_KEY`
   - Value: the project's service-role key from Supabase API settings.
   This key is used only by the scheduled database job to authenticate its server-to-server request to the Edge Function. Keep it private.

The scheduled jobs intentionally do nothing until the Vault secret exists. No email is sent until provider secrets are configured and a participant has actively checked the optional email-reminder consent box.

## Safety and behavior
- No existing participant is automatically opted in.
- The registration form requires the existing parent/guardian permission checkbox. Email reminders have a separate optional checkbox.
- A valid email address is required when opting into email reminders.
- Only registrations with status `accepted` or `active` are eligible.
- Each participant receives at most one email per campaign per ISO week; delivery attempts are logged.
- Each email contains an unsubscribe link with a per-registration random token and an explicit confirmation button.
- Do not run a live send test until the sender domain and Resend account are configured. Use a designated test mailbox first.
