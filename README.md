# CareerOS

AI resume workspace: a professional knowledge base that generates tailored, grounded LaTeX resumes for each job and tracks every application.

- Product brief: [docs/BRIEF.md](docs/BRIEF.md)
- Technical spec: [docs/SPEC.md](docs/SPEC.md)
- Setup and deployment: [docs/SETUP.md](docs/SETUP.md)

Status: M0 (scaffold) in review. M1 (knowledge base) next.

## Layout

```
apps/web         Next.js app (App Router, Tailwind, shadcn/ui, Supabase Auth)
apps/compiler    Tectonic compile service (M3)
packages/core    Zod schemas (ResumeDocument, JobAnalysis); renderer and provenance checker later
packages/db      Drizzle schema and SQL migrations
evals/           Eval set and runner (M2)
```

## Commands

`pnpm dev` · `pnpm test` · `pnpm lint` · `pnpm typecheck` · `pnpm db:generate` · `pnpm db:migrate` · `pnpm eval`
