-- Restrict public registration submissions to application fields only.
DROP POLICY IF EXISTS registrations_public_submit ON public.registrations;
CREATE POLICY registrations_public_submit
ON public.registrations
FOR INSERT
TO anon, authenticated
WITH CHECK (
  status = 'new'
  AND length(trim(coalesce(full_name, ''))) > 0
  AND length(trim(coalesce(class_name, ''))) > 0
  AND length(trim(coalesce(school, ''))) > 0
  AND guardian_consent = true
);

REVOKE INSERT ON TABLE public.registrations FROM anon, authenticated;
GRANT INSERT (
  full_name, email, class_name, school, focus,
  guardian_consent, guardian_name, phone_optional
) ON TABLE public.registrations TO anon, authenticated;

-- Remove implicit PUBLIC execution on internal helpers, then grant only the
-- helpers required by public wrappers, admin UI, and authenticated workflows.
REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA private FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION private.is_abs_admin() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION private.get_public_metrics() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION private.get_public_question_status(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION private.get_public_quiz_questions(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION private.submit_public_question(text, text, text, text, boolean) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION private.submit_public_quiz_attempt(uuid, jsonb, uuid, integer) TO anon, authenticated;

GRANT EXECUTE ON FUNCTION private.get_my_qa() TO authenticated;
GRANT EXECUTE ON FUNCTION private.get_question_answer(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION private.submit_quiz_attempt(uuid, jsonb, integer) TO authenticated;

ALTER DEFAULT PRIVILEGES IN SCHEMA private
REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
