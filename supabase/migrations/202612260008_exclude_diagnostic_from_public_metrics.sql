create or replace function private.get_public_metrics()
returns table(
  accepted_participants bigint,
  published_materials bigint,
  published_quizzes bigint,
  completed_activities bigint
)
language sql
stable
security definer
set search_path = ''
as $function$
  select
    (select count(*) from public.registrations r where r.status in ('accepted','active','completed')),
    (select count(*) from public.materials m where m.is_published = true),
    (select count(*) from public.quizzes q where q.is_published = true and coalesce(q.quiz_type, '') <> 'diagnostic'),
    (select count(*) from public.learning_progress lp where lp.completed = true);
$function$;
