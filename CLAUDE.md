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
