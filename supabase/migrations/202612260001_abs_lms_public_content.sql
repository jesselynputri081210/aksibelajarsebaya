-- ABS LMS public learning and multi-content schema
-- Applied to Supabase project wnlodwouojmitpqkuwjj on 2026-12-26.
-- Non-destructive: existing public tables and records are retained.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
  INSERT INTO public.profiles (id, full_name, role, must_change_password)
  VALUES (NEW.id, coalesce(NEW.raw_user_meta_data->>'full_name', 'Siswa'), 'student', false)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$function$;

ALTER TABLE public.quizzes
  ADD COLUMN IF NOT EXISTS material_id uuid REFERENCES public.materials(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS public.material_videos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  material_id uuid NOT NULL REFERENCES public.materials(id) ON DELETE CASCADE,
  title text NOT NULL,
  youtube_url text NOT NULL,
  video_id text NOT NULL,
  description text,
  channel_name text,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.material_sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  material_id uuid NOT NULL REFERENCES public.materials(id) ON DELETE CASCADE,
  title text NOT NULL,
  author_organization text,
  publication text,
  source_url text NOT NULL,
  publication_year integer,
  description text,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.material_pdfs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  material_id uuid NOT NULL REFERENCES public.materials(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  storage_path text NOT NULL,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS material_videos_material_order_idx ON public.material_videos(material_id, display_order);
CREATE INDEX IF NOT EXISTS material_sources_material_order_idx ON public.material_sources(material_id, display_order);
CREATE INDEX IF NOT EXISTS material_pdfs_material_order_idx ON public.material_pdfs(material_id, display_order);
CREATE INDEX IF NOT EXISTS quizzes_material_id_idx ON public.quizzes(material_id);

ALTER TABLE public.material_videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.material_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.material_pdfs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS material_videos_public_read ON public.material_videos;
CREATE POLICY material_videos_public_read ON public.material_videos FOR SELECT TO anon, authenticated
USING (EXISTS (SELECT 1 FROM public.materials m WHERE m.id = material_id AND (m.is_published = true OR private.is_abs_admin())));
DROP POLICY IF EXISTS material_videos_admin_insert ON public.material_videos;
CREATE POLICY material_videos_admin_insert ON public.material_videos FOR INSERT TO authenticated WITH CHECK ((SELECT private.is_abs_admin()));
DROP POLICY IF EXISTS material_videos_admin_update ON public.material_videos;
CREATE POLICY material_videos_admin_update ON public.material_videos FOR UPDATE TO authenticated USING ((SELECT private.is_abs_admin())) WITH CHECK ((SELECT private.is_abs_admin()));
DROP POLICY IF EXISTS material_videos_admin_delete ON public.material_videos;
CREATE POLICY material_videos_admin_delete ON public.material_videos FOR DELETE TO authenticated USING ((SELECT private.is_abs_admin()));

DROP POLICY IF EXISTS material_sources_public_read ON public.material_sources;
CREATE POLICY material_sources_public_read ON public.material_sources FOR SELECT TO anon, authenticated
USING (EXISTS (SELECT 1 FROM public.materials m WHERE m.id = material_id AND (m.is_published = true OR private.is_abs_admin())));
DROP POLICY IF EXISTS material_sources_admin_insert ON public.material_sources;
CREATE POLICY material_sources_admin_insert ON public.material_sources FOR INSERT TO authenticated WITH CHECK ((SELECT private.is_abs_admin()));
DROP POLICY IF EXISTS material_sources_admin_update ON public.material_sources;
CREATE POLICY material_sources_admin_update ON public.material_sources FOR UPDATE TO authenticated USING ((SELECT private.is_abs_admin())) WITH CHECK ((SELECT private.is_abs_admin()));
DROP POLICY IF EXISTS material_sources_admin_delete ON public.material_sources;
CREATE POLICY material_sources_admin_delete ON public.material_sources FOR DELETE TO authenticated USING ((SELECT private.is_abs_admin()));

DROP POLICY IF EXISTS material_pdfs_public_read ON public.material_pdfs;
CREATE POLICY material_pdfs_public_read ON public.material_pdfs FOR SELECT TO anon, authenticated
USING (EXISTS (SELECT 1 FROM public.materials m WHERE m.id = material_id AND (m.is_published = true OR private.is_abs_admin())));
DROP POLICY IF EXISTS material_pdfs_admin_insert ON public.material_pdfs;
CREATE POLICY material_pdfs_admin_insert ON public.material_pdfs FOR INSERT TO authenticated WITH CHECK ((SELECT private.is_abs_admin()));
DROP POLICY IF EXISTS material_pdfs_admin_update ON public.material_pdfs;
CREATE POLICY material_pdfs_admin_update ON public.material_pdfs FOR UPDATE TO authenticated USING ((SELECT private.is_abs_admin())) WITH CHECK ((SELECT private.is_abs_admin()));
DROP POLICY IF EXISTS material_pdfs_admin_delete ON public.material_pdfs;
CREATE POLICY material_pdfs_admin_delete ON public.material_pdfs FOR DELETE TO authenticated USING ((SELECT private.is_abs_admin()));

GRANT SELECT ON public.material_videos, public.material_sources, public.material_pdfs TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.material_videos, public.material_sources, public.material_pdfs TO authenticated;

CREATE TABLE IF NOT EXISTS public.anonymous_quiz_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id uuid NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
  session_id uuid NOT NULL,
  score numeric(6,2) NOT NULL,
  total_questions integer NOT NULL,
  correct_answers integer NOT NULL,
  answers jsonb NOT NULL DEFAULT '{}'::jsonb,
  duration_seconds integer,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS anonymous_quiz_attempts_quiz_created_idx ON public.anonymous_quiz_attempts(quiz_id, created_at DESC);
CREATE INDEX IF NOT EXISTS anonymous_quiz_attempts_session_idx ON public.anonymous_quiz_attempts(session_id, created_at DESC);
ALTER TABLE public.anonymous_quiz_attempts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS anonymous_quiz_attempts_admin_read ON public.anonymous_quiz_attempts;
CREATE POLICY anonymous_quiz_attempts_admin_read ON public.anonymous_quiz_attempts FOR SELECT TO authenticated USING ((SELECT private.is_abs_admin()));
GRANT SELECT ON public.anonymous_quiz_attempts TO authenticated;

CREATE OR REPLACE FUNCTION public.get_public_quiz_questions(p_quiz_id uuid)
RETURNS TABLE (id uuid, question_text text, options jsonb, difficulty text, order_index integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
AS $function$
  SELECT q.id, q.question_text, q.options, q.difficulty, q.order_index
  FROM public.questions q JOIN public.quizzes z ON z.id = q.quiz_id
  WHERE q.quiz_id = p_quiz_id AND q.is_active = true AND z.is_published = true
  ORDER BY q.order_index, q.created_at;
$function$;

CREATE OR REPLACE FUNCTION public.submit_public_quiz_attempt(
  p_quiz_id uuid, p_answers jsonb, p_session_id uuid, p_duration_seconds integer DEFAULT NULL
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE
  q record; total integer := 0; correct integer := 0; chosen integer;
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
    review := review || jsonb_build_array(jsonb_build_object(
      'question_id', q.id, 'question_text', q.question_text, 'options', q.options,
      'selected_index', chosen, 'correct_index', q.correct_index, 'explanation', q.explanation
    ));
  END LOOP;
  IF total = 0 THEN RAISE EXCEPTION 'Quiz has no active questions.'; END IF;
  result_score := round((correct::numeric / total::numeric) * 100, 2);
  INSERT INTO public.anonymous_quiz_attempts (quiz_id, session_id, score, total_questions, correct_answers, answers, duration_seconds)
  VALUES (p_quiz_id, p_session_id, result_score, total, correct, p_answers, p_duration_seconds)
  RETURNING id INTO attempt;
  RETURN jsonb_build_object('attempt_id', attempt, 'score', result_score, 'total_questions', total, 'correct_answers', correct, 'review', review);
END;
$function$;

ALTER TABLE public.qa_questions ALTER COLUMN student_id DROP NOT NULL;
ALTER TABLE public.qa_questions ADD COLUMN IF NOT EXISTS question_code text;
UPDATE public.qa_questions SET question_code = upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)) WHERE question_code IS NULL;
ALTER TABLE public.qa_questions ALTER COLUMN question_code SET DEFAULT upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
CREATE UNIQUE INDEX IF NOT EXISTS qa_questions_question_code_uidx ON public.qa_questions(question_code);

CREATE OR REPLACE FUNCTION public.submit_public_question(
  p_display_name text, p_subject text, p_topic text, p_question text, p_is_anonymous boolean DEFAULT true
)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE code text;
BEGIN
  IF length(trim(coalesce(p_question, ''))) < 8 OR length(p_question) > 3000 THEN RAISE EXCEPTION 'Question must be between 8 and 3000 characters.'; END IF;
  INSERT INTO public.qa_questions (student_id, display_name, subject, topic, question, is_anonymous, status, is_published)
  VALUES (NULL, CASE WHEN coalesce(p_is_anonymous, true) THEN 'Anonim' ELSE coalesce(nullif(trim(p_display_name), ''), 'Siswa') END,
    nullif(trim(p_subject), ''), nullif(trim(p_topic), ''), trim(p_question), coalesce(p_is_anonymous, true), 'pending', false)
  RETURNING question_code INTO code;
  RETURN code;
END;
$function$;

REVOKE ALL ON FUNCTION public.get_public_quiz_questions(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_quiz_questions(uuid) TO anon, authenticated;
REVOKE ALL ON FUNCTION public.submit_public_quiz_attempt(uuid, jsonb, uuid, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_public_quiz_attempt(uuid, jsonb, uuid, integer) TO anon, authenticated;
REVOKE ALL ON FUNCTION public.submit_public_question(text, text, text, text, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_public_question(text, text, text, text, boolean) TO anon, authenticated;

DROP POLICY IF EXISTS abs_read_published_pdfs ON storage.objects;
CREATE POLICY abs_read_published_pdfs ON storage.objects FOR SELECT TO anon, authenticated
USING (
  bucket_id = 'abs-materials' AND (
    (SELECT private.is_abs_admin())
    OR EXISTS (SELECT 1 FROM public.materials m WHERE m.pdf_path = objects.name AND m.is_published = true)
    OR EXISTS (
      SELECT 1 FROM public.material_pdfs p JOIN public.materials m ON m.id = p.material_id
      WHERE p.storage_path = objects.name AND m.is_published = true
    )
  )
);

CREATE OR REPLACE FUNCTION public.enforce_material_quiz_question_count()
RETURNS trigger LANGUAGE plpgsql SET search_path TO ''
AS $function$
DECLARE active_count integer;
BEGIN
  IF NEW.is_published = true AND NEW.material_id IS NOT NULL THEN
    SELECT count(*) INTO active_count FROM public.questions q WHERE q.quiz_id = NEW.id AND q.is_active = true;
    IF active_count <> 10 THEN RAISE EXCEPTION 'Quiz materi hanya dapat dipublikasikan jika memiliki tepat 10 soal aktif. Saat ini: %.', active_count; END IF;
  END IF;
  RETURN NEW;
END;
$function$;
DROP TRIGGER IF EXISTS enforce_material_quiz_question_count ON public.quizzes;
CREATE TRIGGER enforce_material_quiz_question_count BEFORE INSERT OR UPDATE OF is_published, material_id
ON public.quizzes FOR EACH ROW EXECUTE FUNCTION public.enforce_material_quiz_question_count();
