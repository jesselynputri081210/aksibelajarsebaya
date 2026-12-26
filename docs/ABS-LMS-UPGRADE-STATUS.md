# ABS LMS Upgrade — Development Status

Date: 26 December 2026

## Working copy

- Existing repository retained: `jesselynputri081210/aksibelajarsebaya`
- Production/default branch was not modified.
- Work branch: `work/abs-safe-upgrade-2026-12-26`
- The existing soft-pink ABS design and current HTML/CSS/vanilla-JS stack are retained.

## Backup

A pre-upgrade database snapshot was created in Supabase schema `abs_backup_20261226`.

- Copies of all 16 existing public tables were created.
- Snapshot verification confirmed the existing 149 vocabulary rows, 5 quizzes, 30 questions, 30 answer-key rows, and the single admin profile were copied.
- Storage object metadata was snapshotted. The bucket currently contains 0 file objects, so there were no existing PDF binaries to copy.
- Existing application tables and user data were not deleted or reset.

## Changes applied to the development branch

- Removed public student account registration/login from the learning area; public content is intended to be usable without student accounts.
- Added Google OAuth as the admin sign-in entry point. Supabase Google provider setup is still required before it can authenticate.
- Admin login is available through `/?admin=1`; the legacy `/admin` path now forwards to the same dashboard. The old Decap CMS config remains in the repository but its UI is no longer active.
- Hardened the new-user database trigger so new accounts receive the student role and cannot claim admin automatically. The existing admin profile is preserved.\n- Bound admin authorization to the existing founder email in a private, non-exposed allowlist. Only that existing admin identity is authorized.
- Added relational tables for multiple YouTube videos, references, and PDFs per material.
- Updated the learning-material display order to Video Learning → Sources / References → PDF Material → Quiz.
- Added public quiz-question and quiz-submission RPCs. Correct answers are returned only after submission.
- Added anonymous public Q&A submission with a 16-character reference code and public status lookup. Only published answers are revealed.\n- Added a public explanation of the paper-based pre-test and post-test. Admin can enter each participant's paper scores and dates; impact averages use those recorded scores. The existing diagnostic quiz is retained in the database but excluded from public online quiz play.\n- Moved privileged RPC implementations into the non-exposed private schema; public API functions now act as invoker wrappers.
- Added a database guard that prevents publishing a material-linked quiz unless it contains exactly 10 active questions.
- Added a SQL migration file under `supabase/migrations/`.

## Configuration still required

1. Enable Google provider in Supabase Dashboard → Authentication → Providers → Google. Add this Google authorized redirect URI: `https://wnlodwouojmitpqkuwjj.supabase.co/auth/v1/callback`. Add `https://aksi-belajar-sebaya.netlify.app/?admin=1` to Supabase Auth's allowed redirect URLs. Configure the Google OAuth client ID and secret in Supabase, never in frontend code.
2. Confirm the founder's Google identity maps to the already-existing admin profile. Do not create a second admin.
3. Configure Netlify environment variables / deployment settings only after the OAuth design is finalized.
4. Test private PDF signed URLs with an actual uploaded file and a published material.
5. Add the final ABS session videos, verified source URLs, and PDF materials through the admin interface.

## Not yet complete

- Full admin CRUD for editing/reordering/deleting all material children.
- Full participant management and broader impact analytics (paper pre-test/post-test score entry and averages are now implemented).
- Anonymous activity analytics beyond quiz attempts.
- AI question generation (requires a secured AI API configuration).
- Full cross-device Q&A status lookup.\n- Supabase security advisor still reports the existing leaked-password-protection setting as disabled; it should be enabled in Auth settings.
- Production deployment.

## Safety and deployment

No production deployment was performed. Continue testing on the work branch. Merge to the production branch only after syntax, database, authorization, storage, and mobile checks pass and the founder approves.
