-- Diagnostic assessment is paper-based and is intentionally excluded from public online quiz RPCs.
CREATE OR REPLACE FUNCTION private.get_public_quiz_questions(p_quiz_id uuid)
RETURNS TABLE (id uuid, question_text text, options jsonb, difficulty text, order_index integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
AS $function$
  SELECT q.id, q.question_text, q.options, q.difficulty, q.order_index
  FROM public.questions q JOIN public.quizzes z ON z.id=q.quiz_id
  WHERE q.quiz_id=p_quiz_id AND q.is_active=true AND z.is_published=true
    AND coalesce(z.quiz_type,'') <> 'diagnostic'
  ORDER BY q.order_index,q.created_at;
$function$;

CREATE OR REPLACE FUNCTION private.submit_public_quiz_attempt(
  p_quiz_id uuid,p_answers jsonb,p_session_id uuid,p_duration_seconds integer DEFAULT NULL
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE q record; total integer:=0; correct integer:=0; chosen integer;
  review jsonb:='[]'::jsonb; attempt uuid; result_score numeric(6,2);
BEGIN
  IF p_session_id IS NULL OR jsonb_typeof(p_answers)<>'object' THEN RAISE EXCEPTION 'Invalid quiz submission.'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.quizzes z WHERE z.id=p_quiz_id AND z.is_published=true AND coalesce(z.quiz_type,'')<>'diagnostic') THEN
    RAISE EXCEPTION 'Quiz is not available for online practice.';
  END IF;
  FOR q IN
    SELECT x.id,x.question_text,x.options,k.correct_index,k.explanation
    FROM public.questions x JOIN public.question_answer_keys k ON k.question_id=x.id
    WHERE x.quiz_id=p_quiz_id AND x.is_active=true ORDER BY x.order_index,x.created_at
  LOOP
    total:=total+1;
    chosen:=CASE WHEN (p_answers ? q.id::text) THEN (p_answers->>q.id::text)::integer ELSE -1 END;
    IF chosen=q.correct_index THEN correct:=correct+1; END IF;
    review:=review||jsonb_build_array(jsonb_build_object('question_id',q.id,'question_text',q.question_text,'options',q.options,'selected_index',chosen,'correct_index',q.correct_index,'explanation',q.explanation));
  END LOOP;
  IF total=0 THEN RAISE EXCEPTION 'Quiz has no active questions.'; END IF;
  result_score:=round((correct::numeric/total::numeric)*100,2);
  INSERT INTO public.anonymous_quiz_attempts(quiz_id,session_id,score,total_questions,correct_answers,answers,duration_seconds)
  VALUES(p_quiz_id,p_session_id,result_score,total,correct,p_answers,p_duration_seconds) RETURNING id INTO attempt;
  RETURN jsonb_build_object('attempt_id',attempt,'score',result_score,'total_questions',total,'correct_answers',correct,'review',review);
END;
$function$;
