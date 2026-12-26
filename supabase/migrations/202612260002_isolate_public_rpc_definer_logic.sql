-- Keep public RPC wrappers SECURITY INVOKER; isolate privileged implementation
-- in the non-exposed private schema.

GRANT USAGE ON SCHEMA private TO anon, authenticated;

CREATE OR REPLACE FUNCTION private.get_public_quiz_questions(p_quiz_id uuid)
RETURNS TABLE (id uuid, question_text text, options jsonb, difficulty text, order_index integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
AS $function$
  SELECT q.id, q.question_text, q.options, q.difficulty, q.order_index
  FROM public.questions q JOIN public.quizzes z ON z.id = q.quiz_id
  WHERE q.quiz_id = p_quiz_id AND q.is_active = true AND z.is_published = true
  ORDER BY q.order_index, q.created_at;
$function$;

CREATE OR REPLACE FUNCTION public.get_public_quiz_questions(p_quiz_id uuid)
RETURNS TABLE (id uuid, question_text text, options jsonb, difficulty text, order_index integer)
LANGUAGE sql STABLE SET search_path TO ''
AS $function$
  SELECT * FROM private.get_public_quiz_questions(p_quiz_id);
$function$;

CREATE OR REPLACE FUNCTION private.submit_public_quiz_attempt(
  p_quiz_id uuid, p_answers jsonb, p_session_id uuid, p_duration_seconds integer DEFAULT NULL
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE q record; total integer := 0; correct integer := 0; chosen integer;
  review jsonb := '[]'::jsonb; attempt uuid; result_score numeric(6,2);
BEGIN
  IF p_session_id IS NULL OR jsonb_typeof(p_answers) <> 'object' THEN RAISE EXCEPTION 'Invalid quiz submission.'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.quizzes z WHERE z.id = p_quiz_id AND z.is_published = true) THEN RAISE EXCEPTION 'Quiz is not available.'; END IF;
  FOR q IN
    SELECT x.id, x.question_text, x.options, k.correct_index, k.explanation
    FROM public.questions x JOIN public.question_answer_keys k ON k.question_id = x.id
    WHERE x.quiz_id = p_quiz_id AND x.is_active = true ORDER BY x.order_index, x.created_at
  LOOP
    total := total + 1;
    chosen := CASE WHEN (p_answers ? q.id::text) THEN (p_answers ->> q.id::text)::integer ELSE -1 END;
    IF chosen = q.correct_index THEN correct := correct + 1; END IF;
    review := review || jsonb_build_array(jsonb_build_object('question_id',q.id,'question_text',q.question_text,'options',q.options,'selected_index',chosen,'correct_index',q.correct_index,'explanation',q.explanation));
  END LOOP;
  IF total = 0 THEN RAISE EXCEPTION 'Quiz has no active questions.'; END IF;
  result_score := round((correct::numeric / total::numeric) * 100, 2);
  INSERT INTO public.anonymous_quiz_attempts (quiz_id,session_id,score,total_questions,correct_answers,answers,duration_seconds)
  VALUES (p_quiz_id,p_session_id,result_score,total,correct,p_answers,p_duration_seconds) RETURNING id INTO attempt;
  RETURN jsonb_build_object('attempt_id',attempt,'score',result_score,'total_questions',total,'correct_answers',correct,'review',review);
END;
$function$;

CREATE OR REPLACE FUNCTION public.submit_public_quiz_attempt(
  p_quiz_id uuid, p_answers jsonb, p_session_id uuid, p_duration_seconds integer DEFAULT NULL
)
RETURNS jsonb LANGUAGE sql SET search_path TO ''
AS $function$
  SELECT private.submit_public_quiz_attempt(p_quiz_id,p_answers,p_session_id,p_duration_seconds);
$function$;

CREATE OR REPLACE FUNCTION private.submit_public_question(
  p_display_name text,p_subject text,p_topic text,p_question text,p_is_anonymous boolean DEFAULT true
)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE code text;
BEGIN
  IF length(trim(coalesce(p_question,''))) < 8 OR length(p_question) > 3000 THEN RAISE EXCEPTION 'Question must be between 8 and 3000 characters.'; END IF;
  INSERT INTO public.qa_questions (student_id,display_name,subject,topic,question,is_anonymous,status,is_published)
  VALUES (NULL,CASE WHEN coalesce(p_is_anonymous,true) THEN 'Anonim' ELSE coalesce(nullif(trim(p_display_name),''),'Siswa') END,
    nullif(trim(p_subject),''),nullif(trim(p_topic),''),trim(p_question),coalesce(p_is_anonymous,true),'pending',false)
  RETURNING question_code INTO code;
  RETURN code;
END;
$function$;

CREATE OR REPLACE FUNCTION public.submit_public_question(
  p_display_name text,p_subject text,p_topic text,p_question text,p_is_anonymous boolean DEFAULT true
)
RETURNS text LANGUAGE sql SET search_path TO ''
AS $function$
  SELECT private.submit_public_question(p_display_name,p_subject,p_topic,p_question,p_is_anonymous);
$function$;

REVOKE ALL ON FUNCTION private.get_public_quiz_questions(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION private.submit_public_quiz_attempt(uuid,jsonb,uuid,integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION private.submit_public_question(text,text,text,text,boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.get_public_quiz_questions(uuid) TO anon;
GRANT EXECUTE ON FUNCTION private.submit_public_quiz_attempt(uuid,jsonb,uuid,integer) TO anon;
GRANT EXECUTE ON FUNCTION private.submit_public_question(text,text,text,text,boolean) TO anon;

REVOKE ALL ON FUNCTION public.get_public_quiz_questions(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.submit_public_quiz_attempt(uuid,jsonb,uuid,integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.submit_public_question(text,text,text,text,boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_quiz_questions(uuid) TO anon;
GRANT EXECUTE ON FUNCTION public.submit_public_quiz_attempt(uuid,jsonb,uuid,integer) TO anon;
GRANT EXECUTE ON FUNCTION public.submit_public_question(text,text,text,text,boolean) TO anon;
