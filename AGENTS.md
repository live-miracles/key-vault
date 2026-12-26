# Agent Guide

A non-technical media team adds every stream destination here, and Bunryu reports each output's live status back. Editor-facing screens must stop wrong links being entered and show, in plain words, whether each destination works and what to try if not. Admin screens can stay technical (`DESIGN.md`).

## Where things are

- [CODING_STANDARDS.md](CODING_STANDARDS.md): read before writing code, tests or docs; it says which module owns each rule.
- `GLOSSARY.md`: the project's terms, used in code, UI and issues.
- `docs/adr/`: decisions and why. Read the ones that touch the area, and say so when you contradict one.
- `docs/6-security.md`: read before changing sign-in, access rules, secrets, tables or functions, or the headers in `vercel.json`; its "Rules for changing the code" apply to every change. When asked to deploy or review a deployment, go through its "Before you go live" list and report what you could not check.
- `docs/agents/issue-tracker.md`: GitHub Issues and triage labels.
- `skills/`: shared by Claude Code and Codex through symlinks; add new skills there. `screenshots` shows a UI change.

Not obvious from the file names:

- `supabase/functions/_shared/` is the server's rules, imported by the browser too. `operations.ts` is every operation the browser calls, over a `Store`: `supabase-store.ts` in production, `memory-store.ts` in tests and the demo.
- `supabase/functions/api/` serves the browser and `ingest/` takes Bunryu's heartbeats. `link-hash.ts` is the hash shared with Bunryu.
- `frontend/src/tips.ts` turns a plain `title` into `data-tip` at runtime, so markup keeps writing `title`.
- The service worker (`pwa.ts`, `frontend/sw.js`) is off in `npm run dev`.

## Before committing

Run `npm test`, `npm run format:check`, `npm run lint` and `npm run typecheck`. The pre-commit hook refuses partly staged files.

**Never put the production URL of this app (our Vercel deployment) anywhere on GitHub**: README, docs, issues, PRs, commit messages, the repository's "Website" setting, or the live-miracles.github.io project directory. It is the media team's private link, and anyone who clones the repo deploys their own. Write `https://your-app.vercel.app`.
