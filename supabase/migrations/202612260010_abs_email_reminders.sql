ALTER TABLE public.registrations
  ADD COLUMN IF NOT EXISTS email_reminders_consent boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS email_reminders_consent_at timestamptz,
  ADD COLUMN IF NOT EXISTS email_reminders_unsubscribe_token text UNIQUE
    DEFAULT encode(extensions.gen_random_bytes(32),'hex');

CREATE TABLE IF NOT EXISTS public.abs_email_delivery_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_id uuid NOT NULL REFERENCES public.registrations(id) ON DELETE CASCADE,
  campaign text NOT NULL CHECK (campaign IN ('weekly_challenge','study_reminder')),
  period_key text NOT NULL,
  status text NOT NULL DEFAULT 'processing' CHECK (status IN ('processing','sent','failed')),
  resend_email_id text,
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz,
  UNIQUE (registration_id,campaign,period_key)
);
ALTER TABLE public.abs_email_delivery_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.abs_email_delivery_log FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.abs_email_delivery_log TO service_role;
