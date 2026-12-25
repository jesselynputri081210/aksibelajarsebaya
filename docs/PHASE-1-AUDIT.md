# ABS LMS Upgrade — Phase 1 Audit

Audit date: 2026-12-25  
Repository audited: `jesselynputri081210/aksibelajarsebaya`  
Branch audited: `main`  
Audited commit: `b72338bb4fce9e10cf449cc86529aa095de5404a`

## Executive summary

The current ABS website is a single-file static HTML application. It already contains a useful public-facing learning experience and the cream/lavender/purple visual identity visible in the supplied website screenshot. It is not yet a self-managed LMS: the inspected repository contains no application framework, server code, database schema/migrations, authentication implementation, admin dashboard, test suite, or deployment configuration.

The current site should be upgraded in place through an additive architecture. Do not replace the current experience or assume that the registration spreadsheet is included in the repository.

## Repository inventory

The `main` branch contains one tracked file:

- `index.html` — 30,553 bytes; contains the page markup, all CSS, and client-side JavaScript.

No `package.json`, framework config, backend source, database migration, storage configuration, test configuration, or CI workflow was present in the audited tree.

A second repository named `aksi-belajar-sebaya` also exists and appears to be an older, separate single-HTML version. It has not been changed or merged. Confirm which repository is connected to the production Netlify site before any deployment.

## Existing functionality observed in source

- Public landing page with About, Program, Learning Corner, Impact, FAQ, and registration sections.
- In-page views for Mini Diagnostic Quiz, Practice Corner, Cheat Sheets, Vocabulary Builder, Weekly Challenge, Q&A, and a local progress calculator.
- Responsive CSS and visual tokens:
  - ink: `#25223b`
  - paper: `#fff8f2`
  - pink: `#ffe1ed`
  - lilac: `#eae4ff`
  - mint: `#dff4e8`
  - yellow: `#fff0b8`
  - purple: `#6856c9`
- Registration currently posts name, class, school, and subject interest to an external Google Apps Script web-app endpoint.
- The source contains an empty Q&A form URL placeholder. The Q&A button does not save questions to a database.
- Quiz, practice, vocabulary, weekly challenge, cheat sheet, and progress calculations are hard-coded in the browser.

## Gap analysis against the LMS master requirements

| Area | Current state observed | Upgrade needed |
|---|---|---|
| Admin authentication and roles | Not present | Secure admin/student authentication and server-enforced role-based access |
| Student accounts and dashboard | Not present | Student registration/login, private dashboard and saved history |
| Registration | External Apps Script endpoint; submission feedback is timer-based, not a verified server response | Audit the Apps Script and its destination spreadsheet; migrate or integrate safely |
| Learning materials and PDF viewer | No admin-managed materials or PDF storage/viewer | Database-backed materials, storage, embedded viewer and optional download permissions |
| Video management | Not present | Admin-managed YouTube metadata and safe embed/fallback |
| Question bank | Hard-coded questions only | Database-backed CRUD, filters, drafts, publishing and deduplication |
| Diagnostic quiz | 5 hard-coded questions total | Configurable 10-question diagnostic, split/labelled by subject as required |
| Practice Corner | 2 questions per level in current source | 5 Easy + 5 Medium + 5 HOTS questions, managed from the question bank |
| Weekly Challenge | 1 hard-coded question | 5-question weekly sets, schedule/publish history |
| Vocabulary | 10 hard-coded entries; no level or student progress | Preserve/import existing word list; A1/A2/B1 and review history |
| Cheat Sheets | One static cheat sheet | Admin-managed drafts, publishing, search and PDF export |
| External Games | Not present | Admin CRUD for external links, safe embed when allowed, external-link fallback |
| Q&A | Not connected; placeholder URL is empty | Database-backed questions, moderation, admin replies and private student history |
| Student progress | Local calculator only; does not persist data | Persist quiz attempts, answers, progress and vocabulary history |
| Impact analytics | No live data source; counters remain placeholders | Aggregate only verified database records; no invented metrics |
| Google Sheets | Not integrated as an export/backup workflow in inspected code | Optional controlled export/backup; database remains authoritative |
| Activity log | Not present | Audit log for important admin changes |

## Data and backup findings

The repository itself contains only the HTML source file; no participant database or learning-history store is present in the Git tree.

The registration endpoint and its backing Google Sheet are external to this repository. Their contents, permissions, retention settings, and backup status could not be inspected from the repository. Therefore, the GitHub backup protects the current source code only; it does not yet prove that participant-registration data has been backed up.

Before migrating registration data, obtain a safe export/backup of the Apps Script destination spreadsheet and inspect the Apps Script project. Do not assume that changing the HTML endpoint will preserve old registrations.

## Recommended implementation sequence

1. Confirm production Netlify is connected to `jesselynputri081210/aksibelajarsebaya` and identify the exact Apps Script destination spreadsheet.
2. Export and verify the registration spreadsheet; separately preserve the Apps Script source and deployment settings.
3. Choose/configure the backend project (Supabase is a suitable candidate if the owner creates and controls the project). Keep secrets server-side and enable row-level access policies.
4. Add database migrations and access policies additively; retain the existing public site while backend foundations are tested.
5. Implement authentication and participant management.
6. Implement admin-managed learning content, PDFs, videos, question bank, vocabulary and cheat sheets.
7. Implement quizzes, challenge history, external games and Q&A.
8. Implement student progress, aggregate impact analytics, optional Sheets export and activity logging.
9. Run functional, access-control, data-integrity, privacy and responsive tests in the feature branch/staging environment.
10. Request approval before merging to `main` or deploying to production.

## Safety and release notes

- No production file or database has been changed by this audit.
- A source snapshot branch was created: `backup/pre-lms-upgrade-2026-12-25`.
- A separate development branch was created: `feature/abs-self-managed-lms`.
- This audit report is committed only to the development branch.
- Do not commit service-role keys, passwords, API secrets, or student personal data.
- Because participants are minors, collect only necessary personal information and restrict individual-level data to authorized administrators and the relevant student.
