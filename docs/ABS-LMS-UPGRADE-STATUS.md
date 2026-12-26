# ABS LMS Upgrade — Audit Status

Date: 26 December 2026

## Working copy

- Repository: `jesselynputri081210/aksibelajarsebaya`
- Working branch: `work/abs-safe-upgrade-2026-12-26`
- Integration base: `abs-lms-production-integration`
- Default branch `main` has not been changed by this work.
- Existing HTML/CSS/vanilla-JavaScript design and ABS visual identity are retained.

## Backup and data preservation

- A database snapshot exists in schema `abs_backup_20261226`.
- The snapshot contains copies of the original public tables and the existing quiz/question/answer-key records.
- The snapshot is inside the same Supabase project; it is not an independent disaster-recovery backup.
- The `abs-materials` Storage bucket is private, limited to PDF files up to 10 MB, and currently contains no uploaded PDF objects.
- Existing vocabulary and quiz records were retained. The Practice Corner — Easy set was restored from the snapshot after a destructive test was detected; final verification confirmed 5 quizzes, 30 questions, and 30 answer-key rows.

## Implemented on the working branch

- Public learning pages do not require student account registration or login.
- Admin route is `/?admin=1`; `/admin` redirects to it.
- Google OAuth is the intended admin sign-in method. The Google provider is not yet configured in Supabase.
- New-user trigger assigns the student role; admin access is restricted by a private founder-email allowlist and database RLS.
- Materials support multiple YouTube videos, source references, and PDFs, displayed in the order Video → Sources → PDF → Quiz.
- Public quizzes retrieve questions through RPC and reveal answer review only after submission.
- Diagnostic assessment is excluded from online quiz RPCs and remains paper-based.
- Material-linked quizzes require exactly 10 active questions. Weekly Challenge and each Practice Corner package require exactly 5 active questions and every active question must have an answer key before publication.
- Database triggers prevent editing questions or answer keys while a quiz is published.
- Public Q&A submission returns a reference code; status lookup reveals an answer only after publication.
- Admin dashboard includes management for materials and their child resources, vocabulary, games, cheat sheets, quizzes/questions, registrations, paper-test scores, and Q&A moderation.
- Paper pre-test/post-test scores and dates are stored on participant registrations.
- GitHub Actions checks `lms.js` and inline JavaScript in `index.html` and `admin/index.html`.

## Verification performed

- JavaScript syntax check passed for `lms.js`.
- Inline JavaScript syntax check passed for the website and admin redirect pages.
- Database column audit found no missing selected columns in the application queries; `public_qa` is a verified database view.
- Anonymous-role smoke tests passed for public metrics, public Q&A submission, and public quiz submission. Test submissions were rolled back.
- Anonymous quiz read test passed: diagnostic quiz questions are hidden; a published practice quiz returns its 5 questions.
- Database guard tests passed for quiz publication requirements and for blocking question/key edits while published.
- Storage bucket and access policies were checked.
- Registration security was tightened: public submissions can only insert application fields, must retain `status = 'new'`, and must include guardian consent. Anonymous smoke insert passed and was rolled back; anon/authenticated roles cannot set `status`.
- Internal `private` helper execution was restricted to the exact public-wrapper/admin functions required; direct anonymous access to answer-key helpers and trigger functions is denied.
- Security Advisor recheck reports only the pre-existing leaked-password-protection warning.

## Remaining blockers before production deployment

1. Configure Google OAuth in Supabase and allow the exact production redirect URL. Verify the founder's Google identity maps to the existing admin account. Do not place OAuth secrets in frontend code or chat.
2. Upload a real PDF and test upload, signed viewing, deletion, and Storage cleanup end to end.
3. Confirm which Git branch Netlify uses for production. No Netlify deployment has been triggered from this working branch.
4. Reconcile the local migration filenames with the timestamped migration ledger in Supabase before using Supabase CLI to replay migrations. Do not blindly replay the current migration folder against the already-migrated project.
5. Enable Supabase leaked-password protection; the Security Advisor currently reports this one warning.
6. Complete browser/mobile end-to-end testing with the actual founder OAuth session.

## Not claimed complete

- No production deployment has been performed.
- Email reminders or scheduled Friday/Wednesday notifications are not implemented by this branch.
- Full reordering controls for material resources are not implemented.
- Student-specific vocabulary progress requires an authenticated student profile and is not available in the public no-login flow.
- Real PDF upload/viewing has not been tested because the bucket is empty.
- The database snapshot is not an off-project backup.

## Student-side audit — 26 December 2026

- Fixed a registration form mismatch: the browser no longer sends the protected `status` field; the database default assigns `new`. Anonymous insert with the exact permitted form fields passed in a rollback-only smoke test.
- Hardened public quiz submission in the private database function: every active question must have exactly one submitted answer, every question must have an answer key, and submitted option indexes must be numeric and within the question's options.
- Verified anonymously that an incomplete quiz submission is rejected and a complete five-question practice submission is scored successfully. Both tests ran inside rollback-only transactions.
- Public quiz question retrieval remains limited to active questions in published non-diagnostic quizzes. Public Q&A status lookup only returns an answer when it is published.
- GitHub Actions checks JavaScript syntax; it is not a browser-based end-to-end test.
- PDF viewer now checks that a signed HTTP(S) URL exists before rendering an iframe or download link; a failed signed-URL request shows a clear fallback instead of embedding the current page.
- GitHub Actions syntax checks passed for the registration and PDF fallback frontend changes; this is not a real browser upload/viewing test.

## Admin dashboard audit — 26 December 2026

- Reviewed the admin content, registration, Q&A, quiz, question, vocabulary, game, cheat-sheet, material-child-resource and Storage flows.
- Confirmed the `abs-materials` bucket is private, accepts only `application/pdf`, and has a 10 MiB file-size limit. Storage object policies restrict upload/update/delete to the ABS admin and allow reads only for published material files (plus admin access).
- Confirmed admin table policies for the reviewed content tables use `private.is_abs_admin()`; anonymous/public reads are limited to published content. Registration update/read/delete are admin-only.
- Fixed the question form so a blank answer-index field is rejected instead of silently becoming option A. If saving its answer-key row fails, the newly created question is cleaned up to avoid an orphan.
- Added HTTP(S) URL validation to the admin's new-game form.
- Made new material creation clean up its just-created draft, child metadata, and any uploaded PDF objects if video/source/PDF metadata or PDF pointer setup fails. Publication failure intentionally leaves the content as a draft for recovery.
- These frontend changes are committed on the working branch. The latest GitHub Actions run is queued; do not call this commit CI-verified until that run completes.
- Browser-based admin OAuth, upload, edit, delete and mobile checks remain unverified. No production deployment was made.

- Question editing now restores the previous question fields if the paired answer-key write fails, reducing the chance of a split question/key state.
