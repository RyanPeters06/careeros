# CareerOS technical spec

Dec 15, 2026 · @Ryan

## Overview

This spec defines CareerOS v1: a knowledge base, a grounded tailoring pipeline, LaTeX rendering and compiling, and application tracking. It is written to be the master blueprint for building with Claude Code. Product context is in the CareerOS product brief.

**How to use this doc with Claude Code**

1. Put this spec in the repo as `docs/SPEC.md`, and the CLAUDE.md starter (last section) at the repo root.
2. Build one milestone at a time. Start each session with: "Read docs/SPEC.md and CLAUDE.md, then plan milestone N. Show me the plan before writing code."
3. Each milestone has acceptance criteria. Don't move on until they pass and you can explain the code.
4. When you change a decision, update this spec first, then the code.

**In scope for v1:** single-user accounts with auth (multi-user safe), a knowledge base, resume import, job analysis, retrieval and ranking, generation with provenance, one or two LaTeX templates, a sandboxed compiler, an editor with preview, and a tracker.

**Out of scope for v1:** cover letters, a browser extension, job scraping, analytics dashboards, payments and teams.

## Architecture and tech stack

The app is a single Next.js codebase on Vercel. Supabase handles data, auth and files, and one separate container compiles LaTeX. The browser never holds an API key and never compiles anything.

```
Browser (Next.js UI, Monaco, PDF preview)
   | HTTPS
Next.js server on Vercel (route handlers, tailoring pipeline, provenance checker, LaTeX renderer)
   |-- Supabase (Postgres + pgvector, Auth, Storage, RLS)
   |-- Claude API (Haiku: extract/judge, Sonnet: generate)
   |-- Embeddings API (Voyage AI or OpenAI)
   |-- Compile service (Tectonic in Docker, no network, 15 s limit)
```

The browser talks only to the Next.js server, which calls Supabase, Claude, the embeddings API and the compile service.

| Layer | Choice | Why |
| --- | --- | --- |
| App | Next.js (App Router) + TypeScript | UI and API routes in one repo; server actions for mutations |
| UI | Tailwind, shadcn/ui, dnd-kit, Monaco Editor, react-pdf | Polished components quickly; Kanban drag and drop; code editor; PDF preview |
| Database | Supabase Postgres + pgvector | Relational data and embeddings in the same database; row-level security |
| ORM | Drizzle ORM + drizzle-kit migrations | Typed queries, readable SQL, migrations kept in the repo |
| Auth | Supabase Auth (magic link + Google) | Multi-user from day one for testers |
| Files | Supabase Storage | Uploaded resumes, compiled PDFs |
| LLM | Claude API: a Haiku model for extraction and judging, a Sonnet model for generation | Cheap where you can be, strong where it matters; model IDs live in config |
| Embeddings | Voyage AI or OpenAI embeddings | Claude has no embeddings endpoint; pick one model and fix its dimension in the schema |
| Validation | Zod | One schema serves LLM tool output, API input and form validation |
| Compiler | Tectonic in Docker behind a small HTTP wrapper, on Fly.io or Railway | Isolated from the app; easy to limit and scale |
| Tests | Vitest, Playwright | Unit and end-to-end |

**Repo layout (monorepo, pnpm workspaces)**

```
apps/web            Next.js app
apps/compiler       Tectonic container + HTTP wrapper
packages/core       Zod schemas, ResumeDocument type, LaTeX renderer, provenance checker
packages/db         Drizzle schema + migrations
evals/              Eval set (job descriptions + labels) and runner script
docs/SPEC.md        This spec
```

## Data model

The model has eleven tables. Every row carries `user_id`, every table has an RLS policy `user_id = auth.uid()`, and resume versions are append-only.

| Table | Purpose | Key columns |
| --- | --- | --- |
| `profiles` | Contact header for every resume | `id` (= auth user), `full_name`, `email`, `phone`, `location`, `links jsonb` (GitHub, site, LinkedIn) |
| `entries` | One row per job, project, hackathon, degree, award, volunteer role, certification or leadership role | `kind` enum, `title`, `organization`, `location`, `start_date`, `end_date`, `is_current`, `summary`, `meta jsonb` (GPA, course list, links), `sort_order`, `archived_at` |
| `bullets` | Every bullet you have ever written | `entry_id`, `group_id` (variants of the same achievement share it), `text`, `tags text[]`, `origin` enum (`manual`, `imported`, `ai_approved`), `embedding vector(N)`, `quality jsonb` (lint results) |
| `skills` | Skill vocabulary | `name`, `category` (language, framework, tool, domain), `aliases text[]` |
| `entry_skills` | Which skills each entry used | `entry_id`, `skill_id` |
| `job_descriptions` | Pasted postings | `company`, `title`, `url`, `raw_text`, `text_hash`, `analysis jsonb`, `analysis_model` |
| `tailoring_runs` | One row per AI tailoring attempt, for debugging and evals | `job_description_id`, `prompt_version`, `models jsonb`, `retrieved jsonb` (bullet ids + scores), `output jsonb`, `verifier jsonb`, `input_tokens`, `output_tokens`, `latency_ms` |
| `resume_templates` | LaTeX templates | `slug`, `name`, `version`, `is_system` |
| `resume_versions` | Immutable resume snapshots | `job_description_id`, `tailoring_run_id`, `template_slug`, `template_version`, `document jsonb` (ResumeDocument), `tex_source`, `pdf_path`, `provenance jsonb`, `mode` (`structured` or `raw_tex`), `parent_version_id` |
| `applications` | One row per job applied to | `company`, `role`, `location`, `url`, `job_description_id`, `resume_version_id`, `status` enum, `applied_at`, `notes` |
| `application_events` | Application timeline | `application_id`, `type` enum (`status_change`, `interview`, `note`, `contact`), `occurred_at`, `payload jsonb` |

**Decisions to keep**

- **One `entries` table with a `kind` enum** instead of nine category tables. Categories differ mainly in which fields show up in the form, so the differences go in `meta`.
- **Bullet variants share a `group_id`.** Selection never puts two variants of the same achievement on one resume.
- **Snapshots are append-only.** Editing a saved resume creates a new row with `parent_version_id` set. A version linked to an application is never updated. Enforce this with an RLS policy or trigger that blocks `UPDATE`.
- **The snapshot stores the rendered `tex_source` and the template version,** so old resumes stay identical even after a template changes.
- **Status enum:** `saved`, `applied`, `online_assessment`, `interviewing`, `offer`, `rejected`, `withdrawn`.
- **Indexes:** HNSW on `bullets.embedding`, GIN on `bullets.tags`, unique `(user_id, text_hash)` on `job_descriptions`.

## Knowledge base

The knowledge base is the product's source of truth. It has to be fast to fill (import) and pleasant to grow (variants and tags).

**Entries and bullets**

- Create, edit, archive and reorder entries. The form fields change with `kind` (education shows GPA and courses; projects show links and tech).
- Each entry shows its bullets grouped by achievement (`group_id`). Add a variant, mark one as the default, or drag to reorder.
- Tags are free text with autocomplete from the user's existing tags. AI suggests tags, and nothing is saved until the user accepts.
- Embeddings are computed asynchronously whenever a bullet is created or its text changes.

**Resume import**

1. Upload a .tex, .pdf or .docx file, or paste plain text.
2. Extract the text on the server (.tex: strip commands with a light parser; .pdf: pdf-parse; .docx: mammoth).
3. Claude (Haiku, tool use with a Zod-derived JSON schema) returns `{ profile, entries[], bullets[] }`, with each bullet copied verbatim.
4. A review screen shows everything extracted. The user edits or discards before anything is saved.
5. Deduplication: a new bullet whose cosine similarity to an existing one is ≥ 0.92 is offered as a variant of that bullet's group instead of a new item. The threshold is a starting point.

**Bullet lint (no AI, runs on save)**

- Starts with a strong past-tense verb (from a word list)
- Contains a number or measurable outcome (a warning, not an error)
- Length is 2 lines or less in the default template (about 200 characters)
- No first-person pronouns

**Export:** one-click JSON export of the whole knowledge base.

## AI tailoring pipeline

Code decides *which* bullets go on the resume; the LLM only decides *how they read*, and a verifier checks that nothing new was claimed. Keeping selection deterministic makes it testable and keeps the model from padding the resume.

1. **Analyze the job description** (Haiku, tool use). Input is the raw text. Output is a `JobAnalysis`. Results are cached by `text_hash`.
2. **Retrieve** (code). Embed each requirement and responsibility. For each one, run a pgvector cosine top-k (k = 8) over the user's bullets. Combine that score with lexical overlap between the job's skills and keywords and the bullet's tags and skills. Starting weights are 0.7 vector and 0.3 lexical; tune them on the eval set.
3. **Select** (code, greedy under constraints). Score each entry by the sum of its best bullet scores, plus a recency bonus. Pick entries and bullets under these constraints: one page; 3 to 4 experiences; 2 to 3 projects; 2 to 4 bullets per entry; at most one bullet per `group_id`; education is always included. Store everything retrieved and selected in `tailoring_runs`.
4. **Generate** (Sonnet, tool use returning `ResumeDocument`). The model receives the `JobAnalysis` and the selected bullets with their ids, plus 1 to 2 alternatives per slot. It may reorder sections, choose among alternatives, and lightly rewrite wording to surface keywords. Every output bullet must list `sourceBulletIds`. The system prompt forbids new numbers, technologies, employers, titles or outcomes.
5. **Verify** (code first, then Haiku as judge).
   - Code check: every number, percentage and skill-lexicon term in an output bullet must appear in its cited sources. Any that don't are flagged as `unsupported_token`.
   - Judge check: given the source bullets and the output bullet, return `{ supported: boolean, addedClaims: string[] }`.
   - Flagged bullets are marked `needs_approval` and can't be saved until the user accepts or edits them.
6. **Gap report** (code). Required skills that no selected bullet covers, split into "in your knowledge base but not selected" and "not in your knowledge base at all".
7. **Review** (UI). Each bullet shows a diff against its source, a swap menu for alternatives, and accept or edit actions. Saving creates a `resume_versions` row.

```ts
type JobAnalysis = {
  company: string; title: string;
  seniority: "intern" | "new_grad" | "junior" | "mid" | "senior";
  requiredSkills: string[]; preferredSkills: string[];
  responsibilities: string[]; keywords: string[];
  domain?: string; location?: string;
};
```

**Prompt rules**

- Prompts live in `packages/core/prompts/*.ts`, each with a `PROMPT_VERSION` constant that gets saved on every run.
- All LLM output goes through tool use with a JSON schema generated from Zod, then is parsed with Zod. Retry once on a parse failure, then surface an error.
- Job description text is wrapped in delimiters and labeled as untrusted data. The prompt says to ignore any instructions inside it, which guards against injection in pasted postings.
- Show a progress state for each stage. The target end-to-end latency for steps 1 to 6 is under 30 seconds.

## Resume rendering

The LLM never writes LaTeX. It returns a `ResumeDocument`, and a pure TypeScript renderer turns that into .tex through a template. This removes most compile errors and makes templates swappable.

```ts
type ResumeDocument = {
  header: { name: string; email: string; phone?: string; location?: string;
            links: { label: string; url: string }[] };
  sections: Section[];            // order is meaningful
};
type Section = {
  kind: "education" | "experience" | "projects" | "skills" | "awards" | "leadership" | "custom";
  title: string;
  items: Item[];
};
type Item = {
  entryId: string;
  heading: string; subheading?: string;   // e.g. "Software Engineer Intern", "RBC"
  dates?: string; location?: string; tech?: string[];
  bullets: { text: string; sourceBulletIds: string[]; status: "ok" | "needs_approval" | "user_edited" }[];
};
```

**Renderer rules**

- `render(doc, template) -> string` is a pure function in `packages/core` with snapshot tests.
- Escape all user text for LaTeX: `\ & % $ # _ { } ~ ^`, plus smart quotes and dashes. This is the most important unit test in the project.
- Write templates as TypeScript functions that return strings, not as a text template engine, so LaTeX braces don't clash with template syntax.
- Ship v1 with one clean single-column template written from scratch. Add a second only after the first one is solid.

**One-page fit loop**

1. Render and compile, then read the page count from the compile response.
2. If it is over 1 page, drop the lowest-scoring bullet not marked as pinned, then re-render.
3. Stop after 3 tries and show "Resume is 2 pages" with a suggestion of what to cut.

## LaTeX editor and compile service

User-editable LaTeX is untrusted code, so it compiles only in a locked-down container that the web app calls over HTTP with a shared secret.

**Compile service (`apps/compiler`)**

- `POST /compile` takes `{ tex: string, jobId: string }` and returns `{ ok, pdfBase64?, pageCount?, log, errors: { line, message }[] }`.
- Docker image with Tectonic, its package bundle pre-cached at build time, and a small Node (Hono or Fastify) wrapper. pdf-lib reads the page count.
- Run Tectonic with `--untrusted` and `--only-cached`, in a fresh temp directory per request.
- Container limits: no outbound network, read-only root filesystem except `/tmp`, non-root user, 1 CPU, 512 MB of memory.
- Request limits: 200 KB input, 15 s wall-clock timeout (kill the process group), and a concurrency cap.
- Reject input containing `\write18`, `\input{/`, `\include{/` or `\openin` before compiling, as defense in depth.
- Bearer-token auth from the Next.js server only. Rate limit per user on the Next.js side (for example, 30 compiles per minute).
- The service parses the Tectonic log into `{ line, message }` so the editor can show inline markers.

**Editor (`/resumes/[versionId]/edit`)**

- Split view with Monaco on the left (a custom Monarch tokenizer for LaTeX) and the react-pdf preview on the right.
- **Two modes.** *Structured* (default) edits the `ResumeDocument` through a form, and the .tex is regenerated. *Raw .tex* lets you edit the source directly. Switching to raw sets `mode = raw_tex`, and the version stops syncing from structure, with a warning before you switch.
- Compiles 1 second after typing stops, plus a Compile button and ⌘S. Compile errors show as Monaco markers on the right line.
- Download the PDF, download the .tex, or "Save as new version" (which creates a new snapshot).

## Application tracking

An application is created from a saved resume version, so every application points to the exact PDF that was sent.

- **Create:** from the tailoring review ("Save and track"), or manually with an optional resume version attached.
- **Board:** one Kanban column per status, drag cards between columns with dnd-kit. Every move writes a `status_change` event. Cards show the company, role, days since applying and the next interview date.
- **Detail page:** the job description, a link to the resume version (PDF preview and download), a timeline of events, notes, contacts and interview entries (date, round, notes).
- **Duplicate:** "Reuse for a similar role" starts a new tailoring run from the same job description with the old version as a reference.
- **v1 stats:** counts by status and applications per week only. Conversion analytics wait until there's enough data for them to mean something.

## API surface

Simple CRUD uses server actions. The endpoints below are route handlers because they are long-running, streamed or called from outside the UI. All of them require a Supabase session and scope queries by `user_id`.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/import` | Upload a resume file; returns extracted entries and bullets for review (nothing saved) |
| POST | `/api/import/commit` | Save the reviewed import |
| POST | `/api/bullets/embed` | Recompute embeddings for changed bullets (called after writes) |
| POST | `/api/jobs/analyze` | Job description text in, `JobAnalysis` out (cached by hash) |
| POST | `/api/tailor` | Runs pipeline steps 2 to 6, streaming progress events (SSE); returns `tailoringRunId` and a draft `ResumeDocument` |
| POST | `/api/resumes` | Save a reviewed draft as a `resume_versions` snapshot; rejects any bullet still marked `needs_approval` |
| POST | `/api/resumes/:id/compile` | Render (structured mode) or use the raw .tex, call the compiler, store the PDF, return a signed URL |
| GET | `/api/resumes/:id/download?format=pdf\|tex` | Download the file |
| POST | `/api/applications` | Create an application from a version |
| PATCH | `/api/applications/:id/status` | Move on the board; writes an event |
| GET | `/api/export` | Full knowledge base as JSON |

## UI and screens

Desktop-first, dark navy and neutral theme with one accent color, a left sidebar and shadcn/ui components throughout. Design the empty states carefully, since every tester starts with an empty knowledge base.

| Route | Screen | Must have |
| --- | --- | --- |
| `/` | Dashboard | Counts (entries, bullets, applications by status), recent applications, "Tailor a resume" button |
| `/kb` | Knowledge base | Entries grouped by kind, search, tag filter, "Import resume" |
| `/kb/[entryId]` | Entry detail | Entry form; bullet groups with variants; tag chips; lint warnings |
| `/import` | Import review | Extracted entries and bullets side by side with the source text; edit or discard before saving |
| `/tailor` | Tailor | Paste job description, then a stage progress view, then the review screen |
| `/tailor/[runId]` | Review | Left: resume sections with per-bullet source diff, swap menu, approval flags. Right: gap report and job analysis |
| `/resumes/[versionId]/edit` | Editor | Monaco + PDF preview, structured or raw toggle, compile errors, downloads |
| `/applications` | Board | Kanban by status; quick add |
| `/applications/[id]` | Application | Job description, linked resume PDF, timeline, notes, interviews |
| `/settings` | Settings | Profile header, template choice, API usage this month, JSON export |

**Interaction details that make it feel finished:** a ⌘K command palette (jump to an entry, start tailoring), optimistic updates on the board, skeleton loaders, toasts for background embedding, and keyboard shortcuts in review (A to accept, S to swap, E to edit).

## Evaluation, testing and security

The eval set is what turns this from "an AI wrapper" into an engineering project. Build it in milestone 2, not at the end.

**Eval set (`evals/`)**

- Collect 20 real job descriptions you have already applied to, and save each one as a JSON file.
- For each, hand-label the 6 to 10 bullets from your knowledge base that *should* appear (`gold_bullet_ids`).
- `pnpm eval` runs retrieval and selection (and optionally generation) on all 20 and reports: recall@10 for retrieval, precision and recall of the final selection against the gold labels, the verifier's unsupported-claim rate, tokens and latency.
- Run it on every prompt or scoring change, and keep the history in `evals/results/` so you can show progress ("recall@10 went from 0.62 to 0.85 after adding lexical scoring").

**Tests**

- **Unit (Vitest):** LaTeX escaping (every special character, Unicode, URLs with `%` and `_`), the renderer (snapshots), selection constraints (`group_id` uniqueness, section limits), the provenance code check, and the Zod parsing of tool outputs.
- **Compiler integration:** valid templates compile; malicious input (`\write18`, `\input{/etc/passwd}`, infinite `\loop`, a 10 MB string) is rejected or killed within the time limit.
- **End-to-end (Playwright):** sign in, import a sample resume, tailor a fixture job description (with the LLM mocked), approve, compile, save and track.
- Mock the Claude and embeddings clients behind interfaces, so tests are deterministic and free.

**Security checklist**

- [ ] RLS enabled on every table, with a test that user A cannot read user B's rows
- [ ] Service role key and API keys only on the server, never in a `NEXT_PUBLIC_` variable
- [ ] Compile service unreachable without the bearer token; no network egress from the container
- [ ] Job description text treated as untrusted in every prompt
- [ ] Per-user rate limits on `/api/tailor` and compile
- [ ] Signed, short-lived URLs for PDFs in Storage

## Milestones for Claude Code

There are six milestones, each small enough for a few Claude Code sessions. A milestone is done only when its acceptance criteria pass in CI and you can explain the code.

- [ ] **M0: Scaffold.** pnpm monorepo, Next.js + Tailwind + shadcn/ui, Drizzle connected to Supabase, auth, sidebar layout, CI (lint, typecheck, test). *Done when:* you can sign in on a Vercel preview URL.
- [ ] **M1: Knowledge base.** Schema and RLS, entry and bullet CRUD, variants, tags, lint, embeddings, import with a review screen. *Done when:* your own 3 existing resumes import into a clean knowledge base in under 15 minutes, and the RLS test passes.
- [ ] **M2: Tailoring.** Job analysis, retrieval, selection, generation, verifier, gap report, review UI, `tailoring_runs` logging, and the eval set with `pnpm eval`. *Done when:* recall@10 is at least 0.8 on the eval set and the verifier catches a planted fake metric.
- [ ] **M3: Render and compile.** `ResumeDocument` renderer and template, compile service on Fly.io, editor with preview and error markers, one-page fit loop, downloads. *Done when:* 20 of 20 eval job descriptions produce a 1-page PDF, and every malicious-input test passes. **Dogfood gate: use it for your next real application.**
- [ ] **M4: Tracker.** Applications, board, detail page, events, snapshot immutability. *Done when:* every application links to its frozen PDF, and editing the knowledge base doesn't change it.
- [ ] **M5: Polish and launch.** Empty states, ⌘K, Playwright end-to-end test, README with an architecture diagram and a demo GIF, invite 3 testers. *Done when:* the 3 testers each tailor at least one resume without your help.

**CLAUDE.md starter**

```markdown
# CareerOS

AI resume workspace: knowledge base -> tailored, grounded LaTeX resume -> tracked application.
Full spec: docs/SPEC.md. Read it before planning any milestone.

## Stack
Next.js (App Router) + TypeScript, Tailwind + shadcn/ui, Supabase (Postgres + pgvector, Auth, Storage),
Drizzle ORM, Zod, Claude API, Tectonic compile service in apps/compiler. pnpm workspaces.

## Rules
- Plan first: for any milestone or multi-file change, show a plan and wait for approval.
- The LLM never writes LaTeX. It returns ResumeDocument JSON; packages/core renders .tex.
- Selection of bullets is deterministic code. The LLM may only reword and reorder.
- Every generated bullet must carry sourceBulletIds. Never weaken the provenance checker to make a test pass.
- All LLM output goes through tool use + Zod parsing. Prompts live in packages/core/prompts with a PROMPT_VERSION.
- Every table has user_id and an RLS policy. resume_versions rows are never updated, only appended.
- Secrets stay server-side. Never use NEXT_PUBLIC_ for keys.
- Write tests with the code: unit tests for core logic, mock Claude and embeddings clients.
- Keep components small; server actions for simple CRUD, route handlers for long-running or streamed work.

## Commands
pnpm dev | pnpm test | pnpm lint | pnpm typecheck | pnpm eval | pnpm db:migrate

## Definition of done
Acceptance criteria in docs/SPEC.md pass, CI is green, and the change is explained in the PR description.
```
