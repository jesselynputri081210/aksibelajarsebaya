-- Preserve the legacy status RPC response shape without revealing answers before publication.
CREATE OR REPLACE FUNCTION public.get_question_status(p_code text)
RETURNS TABLE(status text, answer text, answered_at timestamptz)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
  SELECT
    CASE
      WHEN q.is_published = true AND q.answer IS NOT NULL THEN 'answered'
      ELSE 'pending'
    END,
    CASE WHEN q.is_published = true THEN q.answer ELSE NULL END,
    CASE WHEN q.is_published = true THEN q.answered_at ELSE NULL END
  FROM public.qa_questions q
  WHERE q.question_code = upper(trim(coalesce(p_code, '')))
  LIMIT 1;
$function$;
