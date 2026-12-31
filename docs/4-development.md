# Development

For people changing Key Vault itself. To run it for a team, see [Setting up Key Vault](3-setup.md).

## Run it locally

```bash
npm install
npm run dev
```

This serves the demo at `http://localhost:2837` with live reload (set `PORT` to use another port). The demo runs the server's own operations in the browser against an in-memory store with sample events, destinations and statuses, so no account or network is needed.

## Checks

```bash
npm test              # unit tests, no database needed
npm run typecheck     # frontend and server, tests included
npm run lint          # oxlint, type-aware
npm run format:check  # Biome
npm run test:db       # applies the migrations to a throwaway Postgres in Docker (CI runs it too)
```

CI (`.github/workflows/deploy.yml`) runs all of them, builds both the demo and the real site, and fails on any of them. `npm run format` fixes formatting.

`npm install` sets up a [Husky](https://typicode.github.io/husky/) pre-commit hook. It formats staged files with Biome, lints staged TypeScript with oxlint, and refuses a file that has both staged and unstaged edits (stage it in full). Tests sit beside the code they cover, as `*.test.ts`. The rules a change is reviewed against are in `CODING_STANDARDS.md`.

When a Claude Code session starts, a hook (`scripts/warn-behind-master.mjs`, set in `.claude/settings.json`) fetches from GitHub and tells the agent if the branch is behind `master`. It changes no files.

The browser code targets ES2023, so it needs a recent browser: Chrome or Edge 110, Safari 16 or Firefox 115 or newer. The target is set in `build-tools/build.mjs` and the two `tsconfig.json` files.

Use Node 26, the version in `.nvmrc` (CI reads the same file). With [fnm](https://github.com/Schniz/fnm), run `fnm use` in the repository, or `fnm install` the first time. Tests need a Node that can load `.ts` files; some Linux distributions ship a Node without TypeScript support, and the tests fail on the first import. The Node badge at the top of the README is typed by hand, so change it when `.nvmrc` and `engines` move to a new version.

## Build the real site

Set the project URL and the **publishable** key (never a secret key; the build refuses one) and run `npm run build`. The result is in `dist/`. `npm run build:demo` builds the demo instead.

```bash
KEY_VAULT_SUPABASE_URL=https://<project-ref>.supabase.co KEY_VAULT_SUPABASE_PUBLISHABLE_KEY=<publishable key> npm run build
```

## Project structure

```text
├── frontend/
│   ├── src/             # Browser code: ES modules, one entry (main.ts)
│   │   ├── demo/        # The demo's seed data and its in-browser backend
│   │   └── *.ts         # Pure modules (status wording, search, cards, model) and the screens,
│   │                    #   each with its *.test.ts beside it
│   ├── icons/           # App icons for the install (PWA) and the iOS home screen
│   ├── index.html       # HTML shell
│   ├── input.css        # Tailwind CSS source and the theme
│   ├── manifest.webmanifest  # What makes the site installable as an app
│   └── sw.js            # The service worker (see "Install Key Vault as an app")
├── supabase/
│   ├── migrations/      # The database schema
│   └── functions/
│       ├── api/         # One Edge Function: POST /api/<operation>
│       ├── ingest/      # Where bunryu reports its heartbeats
│       └── _shared/     # The rules, shared with the browser where it makes sense:
│                        #   platforms.ts (where a destination can go), access.ts (who may do what),
│                        #   operations.ts (the operations, over a Store), status.ts, types.ts
├── build-tools/         # build.mjs (esbuild, demo and real modes), dev.mjs (dev server),
│                        #   migrations-db-check.mjs (needs Docker)
├── scripts/             # Git and agent hook helpers
├── skills/              # Agent skills (also reached as .claude/skills and .agents/skills)
└── docs/                # These pages, plus adr/ (decisions) and images/
```

## Where the rules live

The rules are written once and used by both the form and the server, so a wrong link cannot be stored by anything that skips the form. The reasons are recorded as decisions in the repository (`docs/adr/`):

1. Platform rules live in one shared module (`0001`).
2. A status is never set by hand: it is derived from bunryu's report (`0002`).
3. The server decides who may do what, and sends the answer with the data (`0003`).
4. The demo runs the real operations, not a copy of them (`0004`).
5. History is a change log, and a restore goes back to a whole version (`0005`).

`GLOSSARY.md` explains why the app exists and defines its terms (input, destination, status). `DESIGN.md` covers the look and the wording rules for each audience.

## Contributing

Issues and ideas are tracked in [GitHub Issues](https://github.com/live-miracles/key-vault/issues). The screens are for a non-technical team, so a change to wording or a message should read in plain words and say what to do next.
