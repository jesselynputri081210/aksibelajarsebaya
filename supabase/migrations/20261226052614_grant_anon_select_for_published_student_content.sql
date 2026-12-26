-- The student site reads only published rows from these tables.
-- RLS policies remain the row-level boundary for anonymous visitors.
GRANT SELECT ON TABLE
  public.materials,
  public.quizzes,
  public.vocabulary,
  public.qa_questions
TO anon;
