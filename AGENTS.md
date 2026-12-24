# Repository Instructions

## Repo skills

Skills live in `skills/` and are shared with Claude Code and Codex through the symlinks `.claude/skills` and `.agents/skills`; add new ones there, not in a tool folder.

- `screenshots` - screenshots of the demo in the dark and light themes (whole page, one element or a zoomed crop), to show a UI change or refresh `docs/images`.

## Code map

Navigation only; correct an entry when a change makes it stale, and add one only for a new module. Terms follow `GLOSSARY.md`.

- `supabase/functions/_shared/` - the server's rules, shared with the browser where that makes sense. `platforms.ts` owns where a destination can go. `access.ts` decides who may do what. `operations.ts` is every operation the browser calls, over a `Store` (`supabase-store.ts` for Postgres, `memory-store.ts` for tests and the demo). `status.ts` reads bunryu's heartbeat and derives each destination's status. `history.ts` rebuilds an earlier version of an event from the change log. `identity.ts` says who is calling, `secrets.ts` holds the one secret, `link-hash.ts` is the hash shared with bunryu, `http.ts` turns a failure into an HTTP answer, `types.ts` holds the shared shapes.
- `supabase/functions/api/` and `ingest/` - the two Edge Functions: `POST /api/<operation>` for the browser, and where bunryu reports its heartbeats. `supabase/migrations/` is the schema.
- `frontend/src/main.ts` - the page's entry point. `app.ts` creates the data store (`store.ts`) and the actions (`actions.ts`) every screen shares. `auth.ts` and `api-client.ts` are the real backend; `demo/` is the demo's, running the real operations in the browser.
- `frontend/src/` screens: `events.ts` (the All events page and the event's card), `destinations.ts` and `destination-form.ts` (the cards and the add/edit dialog), `inputs.ts` and `overview.ts` (the input list), `roles.ts` (Share), `admins.ts`, `history.ts` and `compare.ts`, `bunryu.ts` and `controls.ts` (the corner controls).
- `frontend/src/` page plumbing: `tips.ts` is the one tip bubble for hover, focus and tap (markup keeps writing plain `title`; it becomes `data-tip` at runtime). `pwa.ts` and `frontend/sw.js` are the service worker, the update banner and Refresh's reload for a newer version; both are off in `npm run dev`. `dom.ts` holds the shared DOM helpers (`$`, copy, confirm, `isHoverPointer`). `drag-reorder.ts` is dragging the event cards and the input list into a new order. `menu.ts` is the one popup menu (a card's "more", Copy all, the event card's `⋯`); `event-menu.ts` and `key-menu.ts` say what the event card's and a destination card's list.
- `frontend/src/` DOM-free modules: `model.ts`, `cards.ts`, `bunryu-outputs.ts` (the JSON "Copy all" puts on the clipboard), `search.ts`, `event-list.ts` (which event an address opens, and each event's card), `status-wording.ts`, `format.ts`, `history-format.ts`, `platform-guides.ts`, `html.ts`. `route.ts` keeps the open event and input in the address.
- `build-tools/` - `build.mjs` (esbuild, demo and real modes), `dev.mjs` (the dev server) and `migrations-db-check.mjs` (the Docker database check).
- `docs/` - user, setup, development, bunryu-contract and security docs, indexed in `docs/README.md`; decisions in `docs/adr/`.

## Coding standards

Read [CODING_STANDARDS.md](CODING_STANDARDS.md) before writing code, tests or docs.

## Before committing

Run `npm test` and make sure it passes before every commit. The pre-commit hook formats staged files with Biome, lints staged TypeScript with oxlint, and refuses a file that has both staged and unstaged edits: stage it in full. CI also runs `npm run format:check`, `npm run lint` and `npm run typecheck`; if formatting fails, run `npm run format`.

## Production link stays private

- Never add the production URL of this app (our own Vercel deployment) anywhere on GitHub: not in the README, docs, issues, pull requests, commit messages or the repository's "Website" (homepage) setting. It is the media team's private link; anyone who clones this repository deploys their own and must not be pointed at ours. Use placeholders such as `https://your-app.vercel.app`.
- Do not add a production link to the live-miracles.github.io project directory either.

## Security

- Read `docs/6-security.md` before changing sign-in, access rules, secrets, database tables or functions, or the headers in `vercel.json`. Its "Rules for changing the code" apply to every change.
- When asked to deploy, set up or review a deployment, walk through its "Before you go live" checklist and report which items you could not check.
- Keep the doc true: when a change alters a control or a limit it describes, update it in the same change.

## Agent skills

### Issue tracker

Issues are tracked in GitHub Issues for `live-miracles/key-vault` (via the `gh` CLI). See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-label vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.

`GLOSSARY.md` says why the app exists and who uses it. In short: a non-technical media team adds every stream destination here, and bunryu reports each output's live status back. Editor-facing screens must stop wrong links being entered and must show, in plain words, whether each destination is working and what to try if not. Admin screens can stay technical (see `DESIGN.md`, "Who it is for").
