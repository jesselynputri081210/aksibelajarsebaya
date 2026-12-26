-- Keep anonymous registration restricted by RLS while allowing the student form's two validated fields.
GRANT INSERT (status, email_reminders_consent)
ON TABLE public.registrations
TO anon, authenticated;

-- The existing registrations_public_submit policy still requires status = 'new',
-- non-empty application fields, and guardian_consent = true.
