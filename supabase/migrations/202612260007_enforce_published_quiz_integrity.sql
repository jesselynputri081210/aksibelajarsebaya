CREATE OR REPLACE FUNCTION public.enforce_material_quiz_question_count()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO ''
AS $function$
DECLARE active_count integer; keyed_count integer; required_count integer;
BEGIN
  IF NEW.is_published = true THEN
    SELECT count(*) INTO active_count FROM public.questions q
    WHERE q.quiz_id = NEW.id AND q.is_active = true;
    SELECT count(*) INTO keyed_count FROM public.questions q
    JOIN public.question_answer_keys k ON k.question_id = q.id
    WHERE q.quiz_id = NEW.id AND q.is_active = true;
    IF NEW.material_id IS NOT NULL THEN required_count := 10;
    ELSIF NEW.quiz_type = 'weekly_challenge' THEN required_count := 5;
    ELSIF NEW.quiz_type = 'practice' THEN required_count := 5;
    ELSE required_count := NULL; END IF;
    IF required_count IS NOT NULL AND active_count <> required_count THEN
      RAISE EXCEPTION 'Quiz % harus memiliki tepat % soal aktif. Saat ini: %.', NEW.quiz_type, required_count, active_count;
    END IF;
    IF active_count = 0 THEN RAISE EXCEPTION 'Kuis tidak dapat dipublikasikan tanpa soal aktif.'; END IF;
    IF keyed_count <> active_count THEN
      RAISE EXCEPTION 'Setiap soal aktif harus memiliki kunci jawaban. Soal aktif: %, berkunci: %.', active_count, keyed_count;
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION private.guard_published_quiz_question_mutation()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE old_is_published boolean := false; new_is_published boolean := false;
BEGIN
  IF TG_OP <> 'INSERT' THEN
    SELECT z.is_published INTO old_is_published FROM public.quizzes z WHERE z.id = OLD.quiz_id;
  END IF;
  IF TG_OP <> 'DELETE' THEN
    SELECT z.is_published INTO new_is_published FROM public.quizzes z WHERE z.id = NEW.quiz_id;
  END IF;
  IF coalesce(old_is_published, false) OR coalesce(new_is_published, false) THEN
    RAISE EXCEPTION 'Arsipkan kuis terlebih dahulu sebelum mengubah bank soal.';
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
END;
$function$;

CREATE OR REPLACE FUNCTION private.guard_published_quiz_answer_key_mutation()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE old_is_published boolean := false; new_is_published boolean := false;
  old_quiz_id uuid; new_quiz_id uuid;
BEGIN
  IF TG_OP <> 'INSERT' THEN
    SELECT q.quiz_id INTO old_quiz_id FROM public.questions q WHERE q.id = OLD.question_id;
    SELECT z.is_published INTO old_is_published FROM public.quizzes z WHERE z.id = old_quiz_id;
  END IF;
  IF TG_OP <> 'DELETE' THEN
    SELECT q.quiz_id INTO new_quiz_id FROM public.questions q WHERE q.id = NEW.question_id;
    SELECT z.is_published INTO new_is_published FROM public.quizzes z WHERE z.id = new_quiz_id;
  END IF;
  IF coalesce(old_is_published, false) OR coalesce(new_is_published, false) THEN
    RAISE EXCEPTION 'Arsipkan kuis terlebih dahulu sebelum mengubah kunci jawaban.';
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
END;
$function$;

DROP TRIGGER IF EXISTS guard_published_quiz_question_mutation ON public.questions;
CREATE TRIGGER guard_published_quiz_question_mutation
BEFORE INSERT OR UPDATE OR DELETE ON public.questions
FOR EACH ROW EXECUTE FUNCTION private.guard_published_quiz_question_mutation();

DROP TRIGGER IF EXISTS guard_published_quiz_answer_key_mutation ON public.question_answer_keys;
CREATE TRIGGER guard_published_quiz_answer_key_mutation
BEFORE INSERT OR UPDATE OR DELETE ON public.question_answer_keys
FOR EACH ROW EXECUTE FUNCTION private.guard_published_quiz_answer_key_mutation();
