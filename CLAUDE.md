# TrainLoop

Dog training collaboration app for trainers and handlers: pnpm monorepo with two apps.

- `apps/backend` — NestJS + Prisma + Postgres. Auth: BetterAuth (mounted at `/api/auth/*`, treat as a black box). API docs: Swagger at `/api/docs`.
- `apps/frontend` — React + Vite + TanStack Router/Query, Tailwind + shadcn/ui, `ky` + `zod` API client. Feature folders under `src/features/`.

Backend modules follow the pattern: Prisma model → repository → service → DTO-validated controller (author taken from the session) → frontend zod schema (`features/*/api`) → TanStack Query hook (`features/*/hooks`) → feature component.

**Before writing or changing any UI, read [`DESIGN.md`](DESIGN.md).** It is a contract, not a suggestion — it exists to stop generated screens drifting into generic nested cards.

**Before changing the data model or the structure of the app, check the index of decisions in [`docs/adr/README.md`](docs/adr/README.md).**

## Commands

- `pnpm dev` — everything: env files, Postgres (Docker), migrate, seed, both dev servers
- `pnpm check-all` — audit, design tokens, lint, type-check, unit tests, auth API tests (`backend test:auth`), builds, format check. CI (`verify`) also runs `pnpm knip` and the PostgreSQL tests (`backend test:migration`, `backend test:auth:postgres`, `backend test:seed:postgres`), which `check-all` does not: run `pnpm knip` before pushing.
- `pnpm backend test` / `pnpm frontend test:ci` — unit tests
- `pnpm backend prisma:migrations:run` — create/apply migrations after schema changes

## Conventions

Deliberately sparse — this file grows as the team learns what it expects from generated code. Add rules here when you find yourself repeating the same review feedback.

### Branches and pull requests

- `dev` is the integration branch: every change goes in through a pull request from a feature branch (`feature/<issue>-<short-name>`, `fix/…`, `docs/…`, `chore/…`) cut from `dev`.
- `main` is what runs on staging (`team-5.vsepractical.applifting.dev`). It only receives release pull requests from `dev`; every merge to `main` deploys.
- **1 PR = 1 user-visible change (or 1 focused refactor slice).** Keep PRs around ~400–500 lines when practical: split refactors by component/domain and split larger features into stacked PRs. Open PRs with enough buffer before sprint-end so they get a proper review.
- Both `dev` and `main` require a green CI (`verify`) and one approving review from someone other than the author. The GitHub ruleset asks for both, but every team member is a repository admin and admins can bypass it (including a direct push), so the rule holds only because we keep it: GitHub will not stop you. Never push directly to `dev` or `main` and never merge without the approval and a green `verify`. The only exception is an emergency hotfix or a time-critical release PR (`dev` → `main`) when no second reviewer is available; such a PR states the reason in its description and gets a review afterwards.
- Stacked pull requests (each one containing the previous one's commits) are merged by their author, bottom-up; the reviewer only approves. Merging the lower PR changes the diff of the ones above it, and the `dev` ruleset then refuses an approval from whoever did that merge. Approve the upper PRs only once the lower ones are in.
- Any push to a PR branch (including a rebase onto `dev`) dismisses its existing approvals. Review a PR whenever it is ready, but approve only once its branch is final.
- Reference the user story in the PR with `Refs #62`, not `Closes #62`: the PO closes stories when accepting them (last column of the board). Implementation details belong in the PR description, not in the story.

### Frontend API and mutation boundaries

- Components never import `api`; requests live in `features/*/api`, mutations in `features/*/hooks`.
- Validate API responses at the boundary with `zod` schemas.

### UI controls come from the kit

Need a control that isn't in `src/components/ui/`? Add it with `pnpm dlx shadcn@latest add <name>` — don't hand-roll one in a feature folder, even where a native input would do the job. One accessibility implementation to reason about beats a per-control judgement call.

The CLI puts `shadow-xs`/`shadow-sm` on inputs, textareas and cards. [`DESIGN.md`](DESIGN.md) keeps shadows for things that genuinely float — dialogs, dropdowns, toasts. Strip them.

### The app is already running

Assume the dev servers are up. If something is listening on the app's ports, that is this application: use it. Don't start a second instance, don't restart it, don't run `pnpm dev`.

### Always verify UI in the browser

After any frontend/UI change, open the running app and click through the affected flows. Use a mobile viewport (~390×844) when the screen is mobile-first; cover trenér and psovod when both roles are involved. Tests and type-checks are necessary but not enough — live browser checks are part of done.
