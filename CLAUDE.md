# Makers — Frontend

**Makers** is the internal management app of the FabLab Romagna association.
This file holds the project guidelines for the team and for AI agents (Claude Code and similar), plus the current [project status](#project-status).
Repository: https://github.com/fablabromagna-org/Makers (Gitflow: `master` = released, `dev` = integration; see [Branches and releases](#branches-and-releases)).

> **AI agents:** keep the [Project status](#project-status) section up to date at the end of every task (what was done, what is next, open questions), so the next session knows where the work stopped.

## Language: English only

Everything committed to this repository is written in **English**: code, identifiers, comments, documentation (including this file), commit messages, branch names, PR titles and descriptions, and issue text.

The only exception is user-facing copy: the UI is in **Italian and English** (see [Internationalization](#internationalization)). Conversations with AI agents may happen in any language, but what they write into the repo must be in English.

## Stack

- [Vite](https://vite.dev) + React 19 + TypeScript, SPA routing with [React Router](https://reactrouter.com) (`createBrowserRouter`).
- [shadcn/ui](https://ui.shadcn.com) on **Base UI** primitives, preset **`b4H6FE`** (style `nova`, base color `neutral`, theme `red`, font Roboto, icons `remixicon` via `@remixicon/react`, radius `small`). Tailwind CSS v4; theme tokens in `src/index.css`.
  - Inspect the preset: `pnpm dlx shadcn@latest preset decode b4H6FE`. Add components with `pnpm dlx shadcn@latest add <name>`; follow the `shadcn` skill rules (Base UI uses `render`, not `asChild`).
- API mocks: [MSW](https://mswjs.io) v3 (see [Mocked API](#mocked-api)).
- **The backend is served from the same origin as the frontend, under `/api`** (e.g. `https://<domain>/api/v1/...`). Always call the API with relative URLs (`/api/v1/...`); no API base URL config and no CORS needed. In local development, once a real backend exists, proxy `/api` to it via `server.proxy` in `vite.config.ts`.
- Package manager: **pnpm** (`pnpm install`, `pnpm dlx …`). Do not use `npm` or `yarn`, to avoid mismatched lockfiles.

## Configuration

- **`src/config.ts` is the only module that reads `import.meta.env`.** Everything else imports `config` (typed, validated at startup; an invalid setup shows the list of problems instead of a blank page). Add new variables there **test-first** (`src/config.test.ts`), type them in `src/env.d.ts` and document them in `.env.example`.
- Values live in committed env files: `.env` (all modes) and, when needed, `.env.development` / `.env.production` / `.env.test`. Personal overrides go in `.env.local` (git-ignored). Vite priority: `.env.<mode>.local` > `.env.<mode>` > `.env.local` > `.env`.
- **Frontend config is public** (it ends up in the bundle): client IDs, tenant URL, scopes are fine; secrets never.
- Current variables: `VITE_API_MOCKS` (`true`/`false`), `VITE_AUTH_PROVIDER` (`mock`/`entra`), and for Entra `VITE_ENTRA_CLIENT_ID`, `VITE_ENTRA_AUTHORITY`, `VITE_ENTRA_API_SCOPE`.
- No API base URL: the API is same-origin under `/api`. If the same build must later serve several environments, switch `config.ts` to load a runtime `/config.json`; consumers don't change.

## Running

```bash
pnpm install
pnpm dev          # http://localhost:5173
pnpm typecheck    # tsc -b
pnpm lint
pnpm build
pnpm format       # prettier
pnpm format:check # prettier, no writes (used by CI)
pnpm test         # vitest, single run
pnpm test:watch   # vitest in watch mode (use it while doing TDD)
pnpm test:coverage
```

## Testing: TDD (required)

Every change is test-driven. **No feature or bug fix without tests.**

1. **Red** — write a failing test that describes the behavior (for a bug: a test that reproduces it). Run it and see it fail for the right reason.
2. **Green** — write the minimum code to make it pass.
3. **Refactor** — clean up with the tests green.

A task is done only when `pnpm test`, `pnpm lint`, `pnpm typecheck` and `pnpm build` all pass. When a requirement changes, change the test first.

**Tooling:** [Vitest](https://vitest.dev) + jsdom + [Testing Library](https://testing-library.com) (`@testing-library/react`, `user-event`, `jest-dom`). Config in `vitest.config.ts`, global setup in `src/test/setup.ts`.

**Conventions**

- Test files sit next to the code: `foo.ts` → `foo.test.ts`, `Bar.tsx` → `Bar.test.tsx`.
- Test behavior, not implementation: query by role, label and visible text (`getByRole("button", { name: "Sono presente!" })`), interact with `user-event`, avoid test ids and internal state.
- Pure logic (helpers, formatting, validation) → unit tests. Pages and flows → integration tests that render the real app with `renderApp(url)` from `src/test/render-app.tsx` (real routes, auth provider and mocked API); `signInAsDemoUser()` starts with a session.
- The API is mocked with the **same MSW handlers** as the browser (`src/mocks/node.ts`); latency is skipped in tests. Unhandled requests fail the test. The mock DB is reset after each test; seed state by writing to `db` from `src/mocks/db.ts`.
- For timers use `vi.useFakeTimers()`; when the test also awaits network responses, fake only what is needed (e.g. `{ toFake: ["setInterval", "clearInterval"] }`) and advance with `vi.advanceTimersByTimeAsync`.
- `src/components/ui/` (generated by shadcn) is excluded from coverage and not tested directly.

## CI and releases

- **CI** (`.github/workflows/ci.yml`) runs on every pull request, manually, and is called by Release: install (`--frozen-lockfile`) → `format:check` → `lint` → `typecheck` → `test:coverage` → `build`, then uploads `dist/` as an artifact (7 days). Node 24; pnpm version comes from `packageManager` in `package.json`. Run the same commands locally before pushing.
- **Release** (`.github/workflows/release.yml`) runs on every push to `dev` or `master` (a merged PR): full CI, then [semantic-release](https://semantic-release.gitbook.io) (config in `.releaserc.json`) reads the Conventional Commits since the last tag and, if any is a `feat`, `fix`, `perf` or breaking change, creates the tag and a GitHub Release with the release notes and two assets: `makers-frontend-<tag>.zip` (the CI-built `dist/`, unchanged) and its `.sha256`.
  - `master` → `vX.Y.Z` (stable, "Latest"); `dev` → `vX.Y.Z-dev.N` (pre-release).
  - `docs`, `test`, `chore`, `ci`, `build`, `refactor`, `style` commits alone don't release.
  - Nothing is committed back (no version bump in `package.json`): the tag is the version.
  - The **Terraform pipeline in the infra repository deploys to the CDN by release tag**, downloading the zip asset. It is the only consumer of the assets: keep their names stable.
  - semantic-release stays on v25 (v26 needs Node ≥ 26.13); Dependabot ignores its major bumps until CI moves to Node 26.
- The build is the same for every environment: values come from the committed `.env` files at build time (see [Configuration](#configuration)).

Dark mode follows the system; press `d` to toggle it (from the shadcn template's `ThemeProvider`).

## Internationalization

- [i18next](https://www.i18next.com) + `react-i18next`. Languages: **Italian (default)** and **English**. Setup in `src/i18n/index.ts`; translations in `src/i18n/locales/it.ts` (reference) and `en.ts`, typed as `Messages`, so a missing English key or a mistyped `t("…")` key fails `pnpm typecheck`.
- **Never hard-code user-facing text**: use `t("area.key")` from `useTranslation()`, `<Trans>` for text with links (use a custom tag such as `<policy>`; never `<link>` or other void HTML tags), and `Intl` with `i18n.language` for dates/numbers.
- Initial language: saved choice (`localStorage` key `makers-language`) → first supported browser language → Italian. `setLanguage()` switches and saves; `<html lang>` follows.
- Store raw errors in state and translate at render (`describeError` in `src/i18n/errors.ts`), so messages follow language changes.
- Tests run in Italian (pinned in `src/test/setup.ts`); test English in `src/i18n/i18n-flow.test.tsx`.

## Product rules

- **Every page requires login** unless stated otherwise. Unknown URLs are also behind login (they show the 404 page once signed in).
- **Always preserve the original URL** when redirecting to login: guards send users to `/login?redirect=<path+query+hash>`, the sign-in buttons pass it as `returnTo` (MSAL `state` with Entra), and after sign-in users land back on the original URL. Only same-origin relative paths are accepted (`safeRedirect` in `src/features/auth/redirect.ts`) to avoid open redirects.
- **Credentials are typed only on Microsoft's hosted page** (Entra External ID), on every client. The app never shows email/password forms: `/login` has only buttons ("Accedi", "Crea account", "Continua con Google/Apple") that call `signIn()` of the `AuthClient` (`src/features/auth/auth-client.ts`; mock today, Entra next). Sign-up has no page of its own. Methods: email + password (sign-up collects first name, last name, email, password), Google, Apple.
- **Privacy policy** (https://fablabromagna.org/trasparenza, always opened in a new tab): while `user.privacyConsentRequired` is true, `RequireAuth` shows the consent screen instead of any page (same URL), with the required checkbox "Ho letto e accetto l'informativa sulla privacy."; accepting calls `POST /api/v1/me/privacy-consent`, which records the date. This covers every sign-in method. The login page also shows the notice under the Google/Apple buttons.
- **Form fields use placeholders, not visible labels.** Keep a `FieldLabel` with `className="sr-only"` on every field so it still has an accessible name (tests query fields by label).
- **All API calls are mocked** until the backend is ready. Never call a real backend unless asked; add or update the matching MSW handler whenever you add an endpoint.

## Project structure

```
src/
  main.tsx                   # starts mocks, then renders providers + router
  router.tsx                 # routes: GuestOnly (login) and RequireAuth (everything else, consent screen first)
  lib/api.ts                 # fetch wrapper + typed API client (`api.auth.*`, `api.me.*`, `api.checkin.*`)
  lib/api-types.ts           # API contract shared with the mocks
  mocks/                     # MSW handlers + in-memory mock DB (persisted in localStorage)
  components/ui/             # shadcn components (generated; edit with care)
  components/app-shell.tsx   # signed-in layout: top bar + user menu
  i18n/                      # i18next setup, language detection, locales/it.ts + locales/en.ts, API error messages
  components/language-switcher.tsx  # IT/EN menu (auth pages and top bar)
  features/auth/             # AuthClient (mock/Entra), auth context, route guards, redirect helpers, login page, privacy consent screen and link
  features/checkin/          # check-in card, 6-digit code dialog, status polling, live timer
  features/dashboard/        # home page
  assets/fablab-romagna-logo.svg  # PLACEHOLDER logo, replace with the official one
```

## Mocked API

MSW intercepts `/api/v1/*` in the browser (`src/mocks/handlers.ts`). It uses a service worker (`public/mockServiceWorker.js`, generated by `msw init`); if the browser refuses to register it, it falls back to in-page interception. Disable mocks with `VITE_API_MOCKS=false` (see [Configuration](#configuration)). Mock data is stored in `localStorage` under `makers-mock-db` (clear it to reset).

| Method | Endpoint | Notes |
|---|---|---|
| GET | `/api/v1/auth/me` | Current user `{ id, firstName, lastName, email, privacyConsentRequired }`, `401` if signed out |
| POST | `/api/v1/me/privacy-consent` | Records the privacy policy consent, returns the user |
| POST | `/api/v1/auth/mock-sign-in` | **Mock only**, stands in for the hosted page: `{ provider: "email" \| "google" \| "apple", signUp }`; sign-in → demo user, sign-up → new member who must accept the policy |
| POST | `/api/v1/auth/logout` | **Mock only** (Entra: MSAL logout), `204` |
| GET | `/api/v1/checkin` | `{ active, checkin: { id, startedAt, makerspace } \| null }` |
| POST | `/api/v1/checkin` | `{ code }` (6 digits, no dash) → starts check-in; `422` invalid code |
| POST | `/api/v1/checkin/checkout` | `{ code }` → ends check-in; `422 wrong_makerspace` if the code is for another makerspace |

Errors use `{ error: <code>, message: <fallback message> }`. The UI shows the translation of `error` from `apiErrors` in the locales (add one for every new code) and falls back to `message` only for unknown codes. Session is assumed to be a cookie (`credentials: "include"`).

**Test data (mock only):** any sign-in button signs in as Mario Rossi (`demo@makers.test`, consent already given); "Crea account" creates a new member and shows the consent screen. On-screen codes: `123-456` → "Makerspace Demo", `654-321` → "Laboratorio di prova".

## Commits: Conventional Commits (required)

Every commit follows [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/):

```
<type>(<optional scope>): <description>

[optional body]

[optional footer(s)]
```

**Allowed types**

| Type | When to use it |
|---|---|
| `feat` | A new user-facing feature |
| `fix` | A bug fix |
| `docs` | Documentation only (README, CLAUDE.md, comments) |
| `style` | Formatting, no logic change |
| `refactor` | Code change that neither adds a feature nor fixes a bug |
| `perf` | Performance improvement |
| `test` | Adding or changing tests |
| `build` | Build system, dependencies, package manager |
| `ci` | CI/CD pipelines (GitHub Actions, etc.) |
| `chore` | Maintenance that doesn't touch app code (config, skills, tooling) |
| `revert` | Reverts a previous commit |

**Rules**

- Description in the imperative mood, lowercase, no trailing period, max ~72 characters: `feat(auth): add login form`, not `Added login form.`
- Scope is optional, lowercase, and names the area touched: `ui`, `auth`, `api`, `skills`, `deps`…
- One commit = one logical change. If the message needs an "and", consider splitting it.
- The body explains *why*, not *what*; wrap lines at ~72 characters.
- Breaking changes: `!` after type/scope (`feat(api)!: …`) **and** a `BREAKING CHANGE: <description>` footer.
- Issue references go in the footer: `Closes #12`, `Refs #34`.

**Examples**

```
feat(ui): add maker profile card
fix(api): handle empty response from events endpoint
chore(skills): add shadcn agent skill
refactor(forms)!: replace Radix primitives with Base UI

BREAKING CHANGE: Form components now require the `name` prop.
```

## Branches and releases

[Gitflow](https://nvie.com/posts/a-successful-git-branching-model/):

| Branch | From → into | Releases |
|---|---|---|
| `master` | — | `vX.Y.Z`, production |
| `dev` | — | `vX.Y.Z-dev.N`, pre-release |
| `feature/<name>` | `dev` → PR into `dev` | — |
| `release/<x.y>` | `dev` → PR into `master` | — |
| `hotfix/<name>` | `master` → PR into `master` | — |

- Never push directly to `dev` or `master`: open a PR, CI must be green.
- **After every merge into `master`, merge `master` back into `dev`** (PR `master` → `dev`), so `dev` contains the new tag and its next pre-release counts from it.
- Use merge commits or squash with a Conventional Commit title: the PR title becomes the commit semantic-release reads.
- Dependabot opens its PRs against `dev`.

## Git

- Never commit secrets. `.env` / `.env.<mode>` are committed on purpose (public frontend config); `*.local` files and `.claude/settings.local.json` are git-ignored.
- No `git push --force` on `master` or `dev` without explicit agreement from the team.
- Before editing `.gitignore`, make sure it doesn't ignore source files (`*.js`, `*.css`, `*.html`, …).

## AI agent skills

Shared skills live in `.agents/skills/` and are linked (relative symlinks) from `.claude/skills/`, so everyone gets them after cloning:

- `shadcn` — add, compose and fix shadcn/ui components
- `migrate-radix-to-base` — migrate from Radix UI to Base UI
- `react-best-practices` — React/Next.js performance and patterns
- `composition-patterns` — component APIs (compound components, context)
- `react-view-transitions` — page animations and transitions
- `frontend-design` — visual direction for the UI
- `web-design-guidelines` — accessibility and UX review

To add a skill: `pnpm dlx skills add <owner/repo>`, choose the project-level install, then commit with `chore(skills): …`.

## Security & dependencies

- **CodeQL** (GitHub "default setup", configured in repo settings, not in a workflow file): scans `javascript-typescript` and `actions` with the **extended** security query suite on every push/PR to `master` and weekly. Findings appear under *Security → Code scanning*; fix them like bugs (with a test).
- **Dependabot** (`.github/dependabot.yml`): weekly version updates on Monday for npm/pnpm packages (minor + patch grouped in one PR, majors one per PR) and GitHub Actions (grouped). Commit messages follow Conventional Commits (`build(deps): …`, `ci(deps): …`). Security updates are on in the repo settings and open PRs immediately.
- Secret scanning and push protection are enabled: never commit secrets.
- Review Dependabot PRs like any other: CI must be green; read the changelog for majors.

## Project status

_Last updated: 2026-12-02_

### Done

- Scaffolded Vite + React + TypeScript app with shadcn/ui preset `b5H6FE`, React Router and MSW.
- Auth: buttons-only login page (logo + "Makers", Accedi, Crea account, Google, Apple) for the hosted sign-in page, `AuthClient` abstraction with a mock implementation, auth context, `RequireAuth` / `GuestOnly` guards with original-URL redirect (open-redirect safe).
- Dashboard: greets the user; check-in card with "Sono presente!" → dialog with 6 digit boxes and a fake dash (`123-456`), server-side validation (mocked), polling `GET /api/v1/checkin` every 5 s and when the dialog closes, live elapsed counter with start date/time and makerspace, "Termina presenza" asking the code again.
- Top bar with user menu (sign out) and a 404 page behind login.
- Typed, validated configuration (`src/config.ts`) with committed `.env` files and `.env.example`.
- Switched to shadcn preset `b4H6FE` (red theme, Roboto, Remix icons); app icons migrated from Lucide.
- Privacy policy: one-time consent screen for every member (checkbox, recorded by `POST /api/v1/me/privacy-consent`), notice with link under the Google/Apple buttons.
- i18n with i18next: Italian (default) and English, language picked from the user's choice or the browser, switcher on auth pages and in the top bar, dates and API errors translated.
- CI pipeline on GitHub Actions (format, lint, typecheck, tests, build).
- Gitflow with automatic releases: every merge into `dev` (pre-release) or `master` publishes a GitHub Release with the built site as a zip, for the Terraform CDN deployment.
- CodeQL switched to the extended query suite (JS/TS + Actions); Dependabot version updates for pnpm and GitHub Actions.
- Test suite (Vitest + Testing Library + MSW): redirect helpers, elapsed timer, full auth flow (guards, redirect round-trip, login, Google/Apple, registration, logout) and check-in card (code dialog, validation errors, polling every 5 s, refresh on close, check-out). TDD is now mandatory.
- Verified in the browser: redirect round-trip, sign-up with the consent screen, wrong/valid code, polling, check-out, IT/EN, mobile and dark mode.

### Next / open points

- **Logo:** replace the placeholder `src/assets/fablab-romagna-logo.svg` (and `public/favicon.svg`) with the official FabLab Romagna logo.
- Backend contract is a proposal: align endpoint paths, payloads and error codes with the backend team, then switch off mocks.
- Auth is simulated. Real auth: Microsoft Entra External ID, see [docs/auth-entra-external-id-plan.md](docs/auth-entra-external-id-plan.md). **Decided 2026-12-01: Microsoft's hosted sign-in page (redirect) for everything** (email + password, Google, Apple); no native auth. The buttons-only login page, the consent screen and the mock `AuthClient` are done; `EntraAuthClient` (`src/features/auth/entra-auth-client.ts`: MSAL redirect, `returnTo` in `state`, bearer token in `api.ts`, `ui_locales`) works against the real tenant: run `VITE_AUTH_PROVIDER=entra pnpm dev` (port 5173, the registered redirect URI); the mocked API upserts the member from the token claims. Tenant **Makers** (`makersflr.onmicrosoft.com`): `makers-api`, `makers-spa` and the `makers-signup-signin` user flow were created in the portal on 2026-12-01 and are now managed with Terraform in the sibling `infra` repository (`../infra/entra`; Key Vault `kv-makers-flr` and the Azure resources in `../infra/azure`). The SPA redirect URI is `http://localhost:5173/` (trailing slash, MSAL sends the same). Apple sign-in is configured and verified (details and the 6-month secret renewal in the plan). Still to configure: Google provider, branding, production redirect URI.
- Deployment: the Terraform pipeline in `../infra` that takes a release zip and publishes it to the CDN is still to write; decide the CDN (e.g. Azure Static Web Apps / Storage + Front Door). Branch `dev` and branch protection for `dev`/`master` still to create on GitHub. Per-environment config (dev vs production) is baked at build time; if dev and production need different values, either build per environment or move to a runtime `/config.json`.
- The production bundle is a single chunk > 500 kB; add route-level code splitting when more pages arrive.
