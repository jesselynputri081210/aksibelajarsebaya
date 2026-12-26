# ABS LMS Upgrade — Status & Setup

## Implemented in the upgrade branch

- Existing ABS landing page and soft pink visual identity retained.
- Website connected to Supabase project `ABS-LMS-2026-2027` with a publishable browser key only.
- Student sign-up, sign-in, sign-out; public sign-up always receives the `student` role.
- Direct registration to Supabase with parent/guardian consent. Applicant records are not publicly readable.
- Admin participant review with status changes and CSV export.
- Admin overview includes aggregate counts and average pre-test/post-test comparison when enough attempts exist.
- Published learning materials, private PDF upload with short-lived signed links, in-page PDF viewing, YouTube embed, and external links.
- Vocabulary search, student learning marks, and admin CSV import with duplicate detection. Seeded 149 A1/A2/B1 words from the existing ABS Oxford 3000 CEFR-curated rooms (50 A1, 50 A2, 49 B1).
- External games with manual "Sudah dicoba" tracking.
- Published quizzes and question authoring. Seeded 30 original questions: 10 diagnostic, 5 Easy, 5 Medium, 5 HOTS, and 5 weekly challenge. All 30 answer keys are stored separately and hidden from student-facing question reads.
- Quiz scoring is performed by a database function; invalid/duplicate question submissions are rejected.
- Quiz attempt history records quiz type, including diagnostic/practice/pretest/posttest.
- Weekly challenge publishing archives the previous published challenge when a new published weekly challenge is created.
- Cheat sheet creation and publish/archive controls.
- Student dashboard with quiz history, own Q&A, completed activities, vocabulary mastery counts, and a daily queue capped at 10 new words plus 10 due reviews.
- Q&A submission, admin answer moderation, published-only public Q&A, and a private student Q&A RPC that does not expose student IDs.
- Public impact counters read aggregate counts only; no personal records are exposed.
- RLS enabled on all public application tables.
- Admin authorization is checked against `profiles.role`, not user-editable signup metadata.
- Supabase security issue scan currently returns no security findings.
- GitHub Actions `node --check lms.js` passes on the latest commits.

## Database tables

Existing core tables retained and expanded:
`profiles`, `registrations`, `materials`, `quizzes`, `questions`, `quiz_attempts`, `vocabulary`, `external_games`, `qa_questions`.

Additional tables:
`cheat_sheets`, `student_vocabulary_progress`, `learning_progress`, `game_activity`, `activity_logs`, `qa_replies`, `question_answer_keys`.

## Still required before production

- First admin account must sign up through the website; then a project owner must promote the verified profile to `admin`. Public signup cannot create an admin.
- Complete broader edit/delete screens and more detailed question-bank management.
- Add detailed pretest/posttest cohort analytics and export reports.
- Fine-tune spaced-repetition intervals and add a more detailed vocabulary review history; the daily queue is implemented with a maximum of 10 new words and 10 due reviews.
- Add Google Sheets backup/export integration.
- Optional AI question generation requires a separately configured paid/approved AI provider; it is not represented as active.
- Perform end-to-end browser tests, verify email confirmation settings and storage permissions, and check the live hosting domain before deployment.

## Deployment status

This work remains on `abs-lms-upgrade` and in draft PR #2. The live `main` branch has not been changed. No production deployment has been performed.
