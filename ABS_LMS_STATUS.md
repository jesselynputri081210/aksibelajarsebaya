# ABS LMS Upgrade — Status & Setup

## Current implementation

- Existing single-page ABS site and visual identity are retained.
- `lms.js` connects the site to the Supabase project `ABS-LMS-2026-2027` using its publishable key.
- Student sign-up/sign-in uses Supabase Auth. New accounts are assigned the `student` role by the existing profile trigger.
- Public pages load published learning materials, vocabulary, external games, published quizzes, and moderated Q&A from Supabase.
- Registration form writes directly to `public.registrations` and requires parent/guardian consent.
- Admin content forms support PDF/video materials, vocabulary, external games, quizzes, quiz questions, participant status review, and Q&A moderation.
- Quiz attempts are scored by a database function; answer keys are not exposed through the student-facing question query.
- PDF files are stored in the private `abs-materials` bucket and opened with short-lived signed URLs.
- Student learning history, vocabulary progress, and game activity tables are prepared in the database.

## Database safety

- Row Level Security is enabled on the public tables.
- Admin authorization is checked against `profiles.role`, never against user-editable signup metadata.
- Registration records cannot be read by anonymous visitors.
- Student quiz attempts cannot be inserted directly with arbitrary scores; submissions use `submit_quiz_attempt`.
- Published Q&A is exposed through `public.public_qa` with `security_invoker` and a published-only row policy.
- No service-role key is included in browser code.

## One-time admin setup still required

The first administrator account must be created as a normal user through the website, then promoted by a trusted project owner in Supabase. Do not add an admin role through the public signup form. Once the owner provides the exact email used for the admin login, the profile can be promoted in the database after verifying the matching Auth account.

## Important limitations / next build steps

- Complete editing, deletion, archive, ordering, and bulk import screens are still to be built.
- Quiz question authoring exists, but full quiz review/explanation screens, pre-test/post-test workflows, weekly challenge scheduling, and analytics need further work.
- Student dashboard is a starter view; spaced repetition and detailed progress history need their UI workflows.
- Google Sheets export/backup and AI question generation are not enabled; AI requires a separately configured provider and should remain optional.
- Deployment to the live site has not been performed. This branch is intentionally separate from `main` pending testing and admin-account setup.

## Local validation

The `lms-check.yml` workflow runs `node --check lms.js` on pushes to this upgrade branch. Check GitHub Actions before merging.
