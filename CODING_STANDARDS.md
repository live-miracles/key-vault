# Coding Standards

What a review checks a change against. Where a review tool brings its own heuristics (such as code smells), the rules here win. The format of this file, the formatter, the linter and the git hooks follow [mattpocock/sandcastle](https://github.com/mattpocock/sandcastle) (MIT).

## Design

- **Platform rules live in one module.** Where a destination can go, how a platform and a stream key become an address, and what a pasted key must look like are in `supabase/functions/_shared/platforms.ts` and nowhere else. The form and the server both import it (ADR 0001).
- **The server decides.** Who may do what is decided in `_shared/access.ts` and checked by `_shared/operations.ts`. The browser is sent the answer (`can`) and only shows or hides controls with it. A check that exists only in the browser is not a check (ADR 0003).
- **A status is never set by hand.** It is derived from Bunryu's report in `_shared/status.ts` (ADR 0002).
- **The demo runs the real operations.** `frontend/src/demo/` supplies a store and sample data, never a second copy of a rule (ADR 0004).
- **History is a change log.** An operation that changes data records the change in `operations.ts`, and an earlier version is worked out from that log in `_shared/history.ts`. There is no second way to record or rebuild one (ADR 0005).
- **Keep rules DOM-free and in their own module** (`status-wording.ts`, `search.ts`, `cards.ts`, `history-format.ts`, `model.ts`), with a test beside it. The screen modules (`destinations.ts`, `inputs.ts`, `roles.ts`) only wire that logic to the page. When one of them grows a new decision, move it out.
- **Pass dependencies in.** A module that needs the clock, storage, the network or callbacks takes them as parameters, so a test can drive it.
- **No speculative generality:** no option, wrapper or interface for a need nobody has yet.
- **A second copy of a UI pattern is the cue to extract it** (a dialog, a list row, a menu).
- **Words on screen are plain.** Say what is wrong and what to try next, and keep technical detail for the admin screens (`DESIGN.md`).

## TypeScript

- No `any`. A domain concept gets its own type instead of a bare `string` or `number`.
- Node runs the `.ts` files directly, so use only syntax it can strip (no enums, namespaces or parameter properties), and end local imports in `.ts`.
- The target is ES2023 in recent browsers only (Chrome and Edge 110, Safari 16, Firefox 115).

## Tests

- Test behaviour through a module's exports. Fake only the clock, the network and Supabase, and run the real operations over `memory-store.ts`.
- Expected values are literals, never recomputed the way the code does.
- A bug fix starts with a failing test when the bug is in testable logic.
- A change to a SQL function or table also needs a case in `build-tools/migrations-db-check.mjs` (`npm run test:db`, needs Docker).

## Docs

They answer two questions: what can this app do, and how do I do the non-obvious things. Readers are a non-technical media team (the user guide) and the people who run or change the app. No button-by-button tours.

- A change to a feature, rule, option, or a control or limit in `docs/6-security.md` updates every page that describes it in the same change.
- Say each thing once and link to it. No changelog-style narration.
- A decision that was hard to reach, and that a future reader would be tempted to undo, gets a short ADR in `docs/adr/`.
