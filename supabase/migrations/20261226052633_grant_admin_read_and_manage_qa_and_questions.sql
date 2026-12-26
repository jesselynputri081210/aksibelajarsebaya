-- The admin dashboard needs to read submitted questions and inspect question order.
-- Existing RLS policies still restrict these operations to ABS admins (and published/owned rows where applicable).
GRANT SELECT, UPDATE, DELETE ON TABLE public.qa_questions TO authenticated;
GRANT SELECT ON TABLE public.questions TO authenticated;
