# Coding Standards

How code and docs in this repo should be written. `AGENTS.md` holds the project map and the checks to run; this file holds the rules a review checks a change against. Where a review tool brings its own heuristics (such as code smells), the rules here win.

The format of this file, the formatter, the linter and the git hooks follow [mattpocock/sandcastle](https://github.com/mattpocock/sandcastle) (MIT).

## Design

- **Platform rules live in one module.** Where a destination can go, how a platform and a stream key become an address, and what a pasted key must look like are in `supabase/functions/_shared/platforms.ts` and nowhere else. The form and the server both import it. Never copy a rule into the frontend or into another function (ADR 0001).
- **The server decides.** Who may do what is decided in `_shared/access.ts` and checked by `_shared/operations.ts`. The browser is sent the answer (`can`) with the data and only shows or hides controls with it. A check that exists only in the browser is not a check (ADR 0003).
- **A status is never set by hand.** It is derived from bunryu's report in `_shared/status.ts`. Don't add a way to type one in (ADR 0002).
- **Keep rules DOM-free and in their own module.** Logic that decides something (status wording, search, card contents, history grouping, the data model) lives in a plain module such as `status-wording.ts`, `search.ts`, `cards.ts`, `history-format.ts` or `model.ts`, with a test beside it. The screen modules (`destinations.ts`, `inputs.ts`, `roles.ts`, and so on) only wire that logic to the page. When one of them grows a new decision, move it out.
- **The demo runs the real operations.** `frontend/src/demo/` supplies a store and sample data, never a second copy of a rule (ADR 0004).
- **History is a change log.** An operation that changes data records the change in `operations.ts`, and an earlier version is worked out from that log in `_shared/history.ts`. Don't add a second way to record or rebuild one (ADR 0005).
- **Pass dependencies in.** A module that needs the clock, storage, the network or callbacks takes them as parameters instead of reaching for globals, so a test can drive it. Operations take a `Store`; tests use `memory-store.ts`.
- **Return results rather than mutate.** Prefer a function that returns the new value or a summary over one that edits its arguments in place.
- **Small interfaces, a lot behind them.** Export few functions with simple parameters. Before adding a wrapper, ask what complexity would come back if it were deleted; if none, call the real thing directly.
- **No speculative generality.** Don't add options, parameters or abstraction layers for a need nobody has yet. One implementation needs no interface in front of it.
- **A second copy of a UI pattern is the cue to extract it.** When a change repeats the shape of existing code (a dialog, a list row, a menu), share one helper instead of pasting it with different names.
- **Name what a thing is or does,** using the terms in `GLOSSARY.md` (input, destination, status). If no honest name comes, the design is still unclear.
- **Words on screen are plain.** Editor-facing text is for a non-technical media team: say what is wrong and what to try next, and keep technical detail for the admin screens (`DESIGN.md`, "Who it is for").
- **Security rules apply to every change.** Read `docs/6-security.md` before touching sign-in, access rules, secrets, tables or functions, or the headers in `vercel.json`.

## TypeScript

- `strict` is on for every project, tests included; keep it that way. Don't use `any`: use `unknown` and narrow it, or write the type.
- Give a domain concept its own type (a union of string literals or a small object type) instead of a bare `string` or `number`.
- Fields that always travel together become one type.
- Mark a promise you deliberately don't await with `void`; oxlint fails on an unhandled one.
- Imports of local files end in `.ts`. Node runs the `.ts` files directly (no build step for tests), so use only syntax Node can strip: no enums, no namespaces, no parameter properties.
- The target is ES2023, for recent browsers only (Chrome and Edge 110, Safari 16, Firefox 115 or newer). Use `toSorted` and `toReversed` rather than sorting in place.

## Tests

Tests use `node:test` and `node:assert/strict`, in a `*.test.ts` file beside the module they cover. Build and migration checks are `.mjs` files beside the script they check.

- **Test behaviour through the exports.** A test calls the module's exported functions and checks what they return or report. It doesn't reach into private helpers, and it still passes after a refactor that keeps the behaviour.
- **Fake only what crosses the edge of the app:** the clock, the network and Supabase. Run the real operations over `memory-store.ts`. Don't mock this repo's own modules.
- **Expected values are literals,** worked out by hand or taken from the spec. Never recompute them the way the code does.
- **One behaviour per test,** named for what it shows ("a viewer cannot see the stream key"), not how the code does it.
- **Bug fixes start with a failing test** when the bug is in testable logic.
- **A change to a SQL function or table also needs a case in `build-tools/migrations-db-check.mjs`** (`npm run test:db`, needs Docker).

## Docs

The docs answer two questions only: what can this app do, and how do I do the non-obvious things. Readers are a non-technical media team (the user guide) and the people who run or change the app (setup, development, security).

- Don't explain what the UI already makes obvious: no button-by-button tours, no "click X to do X". Mention a control only when it hides something worth knowing.
- Say each thing once, in the page it belongs to, and link to it from elsewhere. No changelog-style narration or speculative options.
- When a change alters a feature, a rule or an option, update every page in `docs/` and `README.md` that describes it in the same change. When it alters a control or limit described in `docs/6-security.md`, update that page too.
- A decision that was hard to reach, and that a future reader would be tempted to undo, gets a short ADR in `docs/adr/` (context, decision, consequences).
- Never write the production URL of this app anywhere on GitHub; use `https://your-app.vercel.app`.
