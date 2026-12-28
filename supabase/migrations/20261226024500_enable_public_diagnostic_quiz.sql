-- Enable the published 10-question diagnostic quiz for anonymous students.
-- Applied to Supabase project wnlodwouojmitpqkuwjj on 2026-12-26.

CREATE OR REPLACE FUNCTION private.get_public_quiz_questions(p_quiz_id uuid)
RETURNS TABLE(id uuid, question_text text, options jsonb, difficulty text, order_index integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
AS $function$
  SELECT q.id, q.question_text, q.options, q.difficulty, q.order_index
  FROM public.questions q
  JOIN public.quizzes z ON z.id = q.quiz_id
  WHERE q.quiz_id = p_quiz_id
    AND q.is_active = true
    AND z.is_published = true
  ORDER BY q.order_index, q.created_at;
$function$;

CREATE OR REPLACE FUNCTION private.submit_public_quiz_attempt(
  p_quiz_id uuid, p_answers jsonb, p_session_id uuid, p_duration_seconds integer DEFAULT NULL
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE
  q record; total integer := 0; active_total integer := 0; answer_count integer := 0;
  correct integer := 0; chosen integer; chosen_text text; review jsonb := '[]'::jsonb;
  attempt uuid; result_score numeric(6,2);
BEGIN
  IF p_session_id IS NULL OR jsonb_typeof(p_answers) <> 'object' THEN
    RAISE EXCEPTION 'Invalid quiz submission.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.quizzes z WHERE z.id=p_quiz_id AND z.is_published=true) THEN
    RAISE EXCEPTION 'Quiz is not available.';
  END IF;
  SELECT count(*)::integer INTO active_total FROM public.questions x WHERE x.quiz_id=p_quiz_id AND x.is_active=true;
  SELECT count(*)::integer INTO answer_count FROM jsonb_object_keys(p_answers);
  IF answer_count <> active_total THEN
    RAISE EXCEPTION 'Submit exactly one answer for every active question.';
  END IF;
  FOR q IN
    SELECT x.id,x.question_text,x.options,k.correct_index,k.explanation
    FROM public.questions x LEFT JOIN public.question_answer_keys k ON k.question_id=x.id
    WHERE x.quiz_id=p_quiz_id AND x.is_active=true ORDER BY x.order_index,x.created_at
  LOOP
    total := total+1;
    IF q.correct_index IS NULL THEN RAISE EXCEPTION 'A question is missing its answer key.'; END IF;
    IF NOT (p_answers ? q.id::text) THEN RAISE EXCEPTION 'Submit an answer for every active question.'; END IF;
    chosen_text := p_answers ->> q.id::text;
    IF chosen_text IS NULL OR chosen_text !~ '^[0-9]+$' THEN RAISE EXCEPTION 'Answer choices must be valid option indexes.'; END IF;
    chosen := chosen_text::integer;
    IF chosen < 0 OR chosen >= jsonb_array_length(q.options) THEN RAISE EXCEPTION 'An answer choice is outside the available options.'; END IF;
    IF chosen=q.correct_index THEN correct:=correct+1; END IF;
    review:=review||jsonb_build_array(jsonb_build_object('question_id',q.id,'question_text',q.question_text,'options',q.options,'selected_index',chosen,'correct_index',q.correct_index,'explanation',q.explanation));
  END LOOP;
  IF total=0 OR total<>active_total THEN RAISE EXCEPTION 'Quiz has no complete set of active questions and answer keys.'; END IF;
  result_score:=round((correct::numeric/total::numeric)*100,2);
  INSERT INTO public.anonymous_quiz_attempts(quiz_id,session_id,score,total_questions,correct_answers,answers,duration_seconds)
  VALUES(p_quiz_id,p_session_id,result_score,total,correct,p_answers,p_duration_seconds) RETURNING id INTO attempt;
  RETURN jsonb_build_object('attempt_id',attempt,'score',result_score,'total_questions',total,'correct_answers',correct,'review',review);
END;
$function$;
