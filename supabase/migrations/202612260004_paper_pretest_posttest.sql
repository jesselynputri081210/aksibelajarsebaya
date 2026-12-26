-- Store scores from ABS paper-based pre-test and post-test.
ALTER TABLE public.registrations
  ADD COLUMN IF NOT EXISTS pretest_score numeric(5,2),
  ADD COLUMN IF NOT EXISTS posttest_score numeric(5,2),
  ADD COLUMN IF NOT EXISTS pretest_date date,
  ADD COLUMN IF NOT EXISTS posttest_date date;

ALTER TABLE public.registrations
  DROP CONSTRAINT IF EXISTS registrations_pretest_score_range,
  DROP CONSTRAINT IF EXISTS registrations_posttest_score_range;

ALTER TABLE public.registrations
  ADD CONSTRAINT registrations_pretest_score_range
    CHECK (pretest_score IS NULL OR (pretest_score >= 0 AND pretest_score <= 100)),
  ADD CONSTRAINT registrations_posttest_score_range
    CHECK (posttest_score IS NULL OR (posttest_score >= 0 AND posttest_score <= 100));

CREATE INDEX IF NOT EXISTS registrations_pre_post_scores_idx
  ON public.registrations(pretest_score, posttest_score);
