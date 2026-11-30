# Makers — Frontend

Project guidelines for the team and for AI agents (Claude Code and similar).
Repository: https://github.com/fablabromagna-org/Makers (main branch: `master`).

## Language: English only

Everything committed to this repository is written in **English**: code, identifiers, comments, documentation (including this file), commit messages, branch names, PR titles and descriptions, and issue text.

The only exception is user-facing copy that is explicitly localized (e.g. Italian UI strings in translation files). Conversations with AI agents may happen in any language, but what they write into the repo must be in English.

## Stack

- React + [shadcn/ui](https://ui.shadcn.com) (the project is just getting started: update this section when you add `package.json`, the framework and tooling).
- Package manager: **pnpm** (`pnpm install`, `pnpm dlx …`). Do not use `npm` or `yarn`, to avoid mismatched lockfiles.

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

## Git

- Never commit secrets: `.env*` (except `.env.example`) and `.claude/settings.local.json` are in `.gitignore`.
- No `git push --force` on `master` without explicit agreement from the team.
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
