CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

SELECT cron.schedule(
  'abs-weekly-challenge',
  '0 2 * * 3',
  $job$
    SELECT net.http_post(
      url := 'https://wnlodwouojmitpqkuwjj.supabase.co/functions/v1/abs-email-reminders',
      body := '{"campaign":"weekly_challenge"}'::jsonb,
      headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer ' || decrypted_secret)
    )
    FROM vault.decrypted_secrets
    WHERE name = 'ABS_SERVICE_ROLE_KEY';
  $job$
);

SELECT cron.schedule(
  'abs-friday-study-reminder',
  '0 2 * * 5',
  $job$
    SELECT net.http_post(
      url := 'https://wnlodwouojmitpqkuwjj.supabase.co/functions/v1/abs-email-reminders',
      body := '{"campaign":"study_reminder"}'::jsonb,
      headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer ' || decrypted_secret)
    )
    FROM vault.decrypted_secrets
    WHERE name = 'ABS_SERVICE_ROLE_KEY';
  $job$
);
