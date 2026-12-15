# CareerOS product brief

Dec 15, 2026 · @Ryan

## Overview

CareerOS turns one structured record of your career into a tailored, compiled LaTeX resume for any job posting in under 10 minutes, and keeps an exact copy of what you sent where. CareerOS is a working name.

**The problem.** Students applying to 15 to 50 internships a season tailor every resume by hand. The usual loop is to paste your experience into an AI chat, paste in the job description, copy the LaTeX into Overleaf, fix the compile errors, and log the application in a spreadsheet.

- **Context is lost every time.** The AI relearns your history in each chat, and your best bullets are scattered across old conversations.
- **Versions sprawl.** Each tailored resume becomes another Overleaf project. Weeks later, you can't tell which version went to which company.
- **Embellishment slips in.** Chat models add metrics and technologies you never claimed, and it is easy to miss them before you hit submit.
- **Tracking is separate.** The spreadsheet has no link to the resume you actually sent.

## Users and the job to be done

The first user is the builder: a CS student applying to over 15 summer 2027 SWE internships, each with its own tailored LaTeX resume. Three peers who are also recruiting have agreed to test it.

| Segment | Who | Why they care | In v1? |
| --- | --- | --- | --- |
| Builder | CS student recruiting for SWE internships | Tailors every application already; wants it faster and organized | Yes |
| Early testers | 3 engineering students recruiting this season | Same workflow, less patience for LaTeX | Yes |
| Later | New grads, bootcamp grads, career switchers | Larger, broader market | No |

**Job to be done:** "When a posting I want opens, help me send a resume that fits it, built only from things I have actually done, in under 10 minutes. Then keep a record of what I sent."

## The solution

One knowledge base in, one grounded and compiled resume out, saved with the application it was for.

1. **Build the knowledge base.** Upload your existing .tex or PDF resumes. AI splits them into entries (jobs, projects, hackathons, education, awards) and bullets for you to review. Then add more bullet variants and tags over time.
2. **Paste a job description.** AI pulls out the required and preferred skills, responsibilities, keywords and seniority.
3. **Tailor.** The app retrieves and ranks your most relevant bullets, and AI proposes a one-page resume. Every bullet links back to the source bullet(s) it came from.
4. **Review.** A side-by-side view lets you accept, swap or edit each bullet. Any claim not found in your sources is flagged and needs your approval.
5. **Compile.** The resume renders into a LaTeX template and compiles to a PDF preview. You can edit the .tex directly if you want.
6. **Save as an application.** The exact resume is frozen as a snapshot and added to your application tracker.

**Key features**

- **Knowledge base**: entries, unlimited bullet variants per achievement, tags and skills
- **Provenance**: every generated bullet cites its sources, and new claims need approval
- **Gap report**: lists job requirements with no matching evidence in your knowledge base
- **LaTeX editor**: Monaco editor, live PDF preview, compile errors shown on the right line, .tex and PDF download
- **Tracker**: Kanban board by status, with each application linked to its frozen resume

## Differentiation

CareerOS competes on grounding and ownership, not on being the only AI resume tool. Existing tools usually start from one resume and rewrite it. CareerOS starts from your whole history and proves where each line came from.

| Alternative | What it does well | Where CareerOS is different |
| --- | --- | --- |
| AI chat + Overleaf (current workflow) | Flexible, full LaTeX control | Persistent knowledge base, provenance checks, versions tied to applications |
| Teal | Resume builder plus job tracker in one place | Bullet variant library, LaTeX output, flags unsupported claims |
| Jobscan | Keyword match scoring against a posting | Generates the resume rather than only scoring it; the gap report is grounded in your own evidence |
| Rezi, Kickresume | Fast AI-written resumes from templates | Never invents content; you own the .tex source |

These competitor descriptions are general characterizations, not a feature audit. Check them before using them in a pitch.

**Why this matters for the builder:** the provenance pipeline, retrieval eval set and sandboxed compiler are real engineering problems with trade-offs you can defend in an interview.

## Principles and non-goals

**Principles**

- **Grounded by default.** No claim reaches a resume without a source bullet, unless the user explicitly approves it.
- **The user owns the output.** The .tex source, the PDF and a JSON export of the knowledge base are always downloadable.
- **Sent means frozen.** A resume attached to an application is an immutable snapshot. Later edits to the knowledge base never change it.
- **Human in the loop.** AI proposes and the user approves. Nothing is submitted anywhere automatically.
- **Fast beats clever.** The core loop, from job description to PDF, must take under 10 minutes.

**Non-goals for v1**

- Auto-applying to jobs, or scraping LinkedIn and job boards
- Cover letters (planned for v2)
- An "ATS score" or any other unexplained match number
- Native mobile apps (desktop web first)
- Teams, recruiters, sharing or payments

## Success metrics

v1 succeeds if the builder uses it for every application for the rest of recruiting season and stops opening Overleaf. All targets below are proposed starting points.

| Metric | Target | How it's measured |
| --- | --- | --- |
| Time from job description to final PDF | Under 10 min (median) | Timestamps on the tailoring run and the saved version |
| Generated bullets accepted without edits | 60% or more | Review screen actions |
| Unsupported claims in saved resumes | 0 | Provenance checker on every saved version |
| Compile success on generated .tex | 99% or more | Compile service logs |
| Retrieval recall@10 | 0.8 or more | Offline eval set of 20 hand-labeled job descriptions |
| Builder usage | Every application from launch onward | Count of applications with a linked resume version |
| Tester adoption | Each of 3 testers tailors 5 or more resumes | Per-user application count |

## Risks and open questions

The biggest risk is scope creep. The second is a LaTeX compiler that runs untrusted input.

| Risk | Mitigation |
| --- | --- |
| Scope creep kills momentum | Ship the core loop first: knowledge base, tailoring, compile, save. The tracker and analytics come after. |
| LaTeX compilation can read files or hang | Separate compile service in a container: no network, no shell escape, time and memory limits |
| The AI still embellishes | Code-level check on numbers and technology names, an LLM judge pass, and user approval for flagged lines |
| API cost per tailoring run | Small model for extraction, larger model only for generation, cache job analysis by hash; measure cost per run in the first week |
| Personal data (phone, email, work history) | Supabase row-level security on every table, keys only on the server, no third-party analytics |
| Crowded market | Treat v1 as a tool and portfolio piece, not a startup. Only revisit if testers keep using it unprompted. |

**Open questions**

- [ ] Final name: "CareerOS" is probably taken elsewhere, so check domains and GitHub
- [ ] Multi-user from day one (recommended, since there are 3 testers) or single-user first?
- [ ] Where to host the compile service (Fly.io, Railway or a small VM)
- [ ] Who pays for API calls for testers: one shared key with per-user limits, or testers bring their own key?
- [ ] Templates: write them from scratch, or adapt an openly licensed student template after checking its license?

## Milestones

| Phase | Weeks | Scope |
| --- | --- | --- |
| Knowledge base | 1 to 2 | Auth + schema, entries and bullets, resume import |
| Tailoring | 3 to 4 | Job analysis, retrieve + rank, provenance check |
| LaTeX + compile | 5 to 6 | JSON to LaTeX, compile service, editor + preview |
| Dogfood gate | end of 6 | Builder uses it for real applications |
| Tracker | 7 | Applications, frozen versions, Kanban board |
| Eval + launch | 8 | Eval set + tests, deploy, onboard testers |
| Launch gate | end of 8 | 3 testers onboarded |

The tracker waits until tailoring and compiling work end to end, because the builder should be using the core loop for real applications by week 6. The full task breakdown is in the CareerOS technical spec.
