# Makers — Frontend

Linee guida del progetto per il team e per gli agenti AI (Claude Code e simili).
Repository: https://github.com/fablabromagna-org/Makers (branch principale: `master`).

## Stack

- React + [shadcn/ui](https://ui.shadcn.com) (il progetto è in fase di avvio: aggiorna questa sezione quando aggiungi `package.json`, framework e tool).
- Package manager: **pnpm** (`pnpm install`, `pnpm dlx …`). Non usare `npm` o `yarn` per non generare lockfile diversi.

## Commit: Conventional Commits (obbligatorio)

Ogni commit segue [Conventional Commits 1.0.0](https://www.conventionalcommits.org/it/v1.0.0/):

```
<tipo>(<scope opzionale>): <descrizione>

[corpo opzionale]

[footer opzionale]
```

**Tipi ammessi**

| Tipo | Quando usarlo |
|---|---|
| `feat` | Nuova funzionalità per l'utente |
| `fix` | Correzione di un bug |
| `docs` | Solo documentazione (README, CLAUDE.md, commenti) |
| `style` | Formattazione, nessun cambio di logica |
| `refactor` | Modifica del codice che non aggiunge feature né corregge bug |
| `perf` | Miglioramento delle prestazioni |
| `test` | Aggiunta o modifica di test |
| `build` | Build, dipendenze, package manager |
| `ci` | Pipeline CI/CD (GitHub Actions, ecc.) |
| `chore` | Manutenzione che non tocca il codice dell'app (config, skill, tooling) |
| `revert` | Annulla un commit precedente |

**Regole**

- Descrizione all'imperativo, minuscola, senza punto finale, max ~72 caratteri: `feat(auth): add login form`, non `Added login form.`
- Scope facoltativo, in minuscolo, che indica l'area toccata: `ui`, `auth`, `api`, `skills`, `deps`…
- Un commit = una modifica logica. Se il messaggio richiede "e", valuta di dividerlo.
- Il corpo spiega il *perché*, non il *cosa*; righe a capo a ~72 caratteri.
- Breaking change: `!` dopo tipo/scope (`feat(api)!: …`) **e** footer `BREAKING CHANGE: <descrizione>`.
- Riferimenti alle issue nel footer: `Closes #12`, `Refs #34`.
- Lingua dei messaggi: inglese.

**Esempi**

```
feat(ui): add maker profile card
fix(api): handle empty response from events endpoint
chore(skills): add shadcn agent skill
refactor(forms)!: replace Radix primitives with Base UI

BREAKING CHANGE: Form components now require the `name` prop.
```

## Git

- Non committare segreti: `.env*` (tranne `.env.example`) e `.claude/settings.local.json` sono in `.gitignore`.
- Niente `git push --force` su `master` senza accordo esplicito del team.
- Prima di modificare `.gitignore` verifica di non ignorare sorgenti (`*.js`, `*.css`, `*.html`, …).

## Skill per agenti AI

Le skill condivise sono in `.agents/skills/` e collegate (symlink relativi) da `.claude/skills/`, così sono disponibili a tutti dopo il clone:

- `shadcn` — aggiungere, comporre e sistemare componenti shadcn/ui
- `migrate-radix-to-base` — migrazione da Radix UI a Base UI
- `react-best-practices` — performance e pattern React/Next.js
- `composition-patterns` — API dei componenti (compound components, context)
- `react-view-transitions` — animazioni di pagina e transizioni
- `frontend-design` — direzione visiva della UI
- `web-design-guidelines` — revisione di accessibilità e UX

Per aggiungere una skill: `pnpm dlx skills add <owner/repo>`, scegliendo l'installazione di progetto, poi committa con `chore(skills): …`.
