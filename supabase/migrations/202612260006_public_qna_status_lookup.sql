ALTER TABLE public.qa_questions
  ALTER COLUMN question_code SET DEFAULT upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 16));

CREATE OR REPLACE FUNCTION private.get_public_question_status(p_question_code text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE q record;
BEGIN
  SELECT question_code,status,question,answer,is_published,created_at INTO q
  FROM public.qa_questions WHERE question_code=upper(trim(coalesce(p_question_code,'')));
  IF NOT FOUND THEN RETURN jsonb_build_object('found',false); END IF;
  RETURN jsonb_build_object(
    'found',true,'question_code',q.question_code,
    'status',CASE WHEN q.is_published=true AND q.answer IS NOT NULL THEN 'published' WHEN q.status='answered' THEN 'answered' ELSE 'pending' END,
    'question',q.question,
    'answer',CASE WHEN q.is_published=true AND q.answer IS NOT NULL THEN q.answer ELSE NULL END,
    'created_at',q.created_at
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_public_question_status(p_question_code text)
RETURNS jsonb LANGUAGE sql STABLE SET search_path TO ''
AS $function$
  SELECT private.get_public_question_status(p_question_code);
$function$;

REVOKE ALL ON FUNCTION private.get_public_question_status(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.get_public_question_status(text) TO anon;
REVOKE ALL ON FUNCTION public.get_public_question_status(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_question_status(text) TO anon;
