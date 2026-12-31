# Key Vault design

The visual language of Key Vault. It is adapted from the Linear analysis in
[awesome-design-md](https://github.com/VoltAgent/awesome-design-md) (`design-md/linear.app`): a near-black canvas, hairline borders, one indigo accent, tight radii. It should feel calm: color is kept for status and for what can be pressed, so trouble is the loudest thing on a page. The tokens live in `frontend/input.css` (`@theme`); change them there, not in templates.

## Where it differs from Linear

- **Density.** This is a control-room tool used on a phone as often as a desktop, so controls are compact (32 px buttons, 36 px inputs) and rows are tight.
- **Status colors.** Linear has one chromatic accent. Key Vault shows stream status, so it adds four, used only for that and for errors.
- **Quiet icons.** Icon buttons (`btn-ghost`) are grey and turn to the text color under the pointer. The accent is for the primary button, links in a form and focus, never for a row of icons.
- **Plain canvas.** Nothing is drawn behind the page.
- **System fonts.** Inter is first in the stack but not downloaded: the app must load fast on a venue network. Windows 11 falls back to Segoe UI Variable.

## Colors

| Token                      | Value                 | Use                                  |
| -------------------------- | --------------------- | ------------------------------------ |
| `base-100`                 | `#0a0b0d`             | Canvas                               |
| `base-200`                 | `#121316`             | Surface: table, cards, menus, inputs |
| `surface-2` / `surface-3`  | `#17181c` / `#1e2025` | Dialogs / hover and selected         |
| `base-300`                 | `#22242a`             | Hairline borders, inset panels       |
| `hairline-strong`          | `#31343c`             | Control borders                      |
| `base-content`             | `#eeeff1`             | Text                                 |
| `ink-muted` / `ink-subtle` | `#b6bac4` / `#888d98` | Secondary text, column headers       |
| `primary`                  | `#5e6ad2`             | Primary buttons, focus border        |
| `accent`                   | `#828fff`             | Accent text and icons                |

Status (the color of a key row and card, from bunryu's heartbeat):

| Status                           | Token               | Tint class     |
| -------------------------------- | ------------------- | -------------- |
| Running                          | `success` `#4cb782` | none           |
| Warning                          | `warning` `#e5a23c` | `tint-warning` |
| Error, or stopped after failures | `error` `#f0616d`   | `tint-error`   |
| Configured, not running          | `accent`            | none           |
| Not configured in bunryu         | none                | none           |

Only a warning or an error colors a card; a live or waiting one stays plain, and its status pill says the rest. The color is mostly in the card's border, with a trace in its surface (`--tint-border`, `--tint`), and the words on it stay in the text color, with the status color on their icon. Only bunryu's report colors a row; there is no manual color.

## Light theme

Dark is the default. A sun / moon button in the app controls (`#theme-btn`, beside Refresh) switches to light and back, and the last choice is kept in `localStorage` under `key-vault-theme` (`theme.ts`). The theme is the `data-theme` attribute on `<html>`; a few lines in the page `<head>` apply a saved "light" before the first paint so it never flashes dark. A person who has never chosen gets dark, whatever the operating system prefers. `theme.ts` also keeps `<meta name="theme-color">` in step (the manifest stays dark, since it is read before any choice).

Linear ships no light theme, so the values are Key Vault's own, in the same family: a cool near-white canvas, white surfaces, hairlines in cool grey, and the same indigo. They are overrides of the same token names under `:root[data-theme='light']` in `frontend/input.css`, so no template knows which theme is on. Rules:

| Token                          | Light                         | Note                                                                                         |
| ------------------------------ | ----------------------------- | -------------------------------------------------------------------------------------------- |
| `base-100` / `base-200`        | `#f4f5f7` / `#ffffff`         | Canvas / surfaces (cards, dialogs, inputs)                                                   |
| `surface-3`                    | `#eceef2`                     | Hover and selected                                                                           |
| `base-300` / `hairline-strong` | `#e3e5ea` / `#cdd1d9`         | Hairlines / control borders                                                                  |
| `base-content`                 | `#16181d`                     | Text                                                                                         |
| `ink-muted` / `ink-subtle`     | `#3f4450` / `#5f6573`         | Secondary text, column headers (both pass 4.5:1 on white)                                    |
| `primary` / `accent`           | `#5e6ad2` / `#4a56bd`         | Buttons (white text) / accent text and icons, darker than in dark mode so they read on white |
| `success` `warning` `error`    | `#17794d` `#9a5b06` `#c9303e` | Darker than in dark mode, so status text reads on a tinted card                              |

- Status tints are gentler (`--tint`, `--tint-border` and `--pill` hold the percentages per theme).
- Anything that is an image or a shadow cannot read a text color, so it has a variable (`--backdrop`, `--shadow-card`, `--shadow-popup`, `--shadow-dialog`) or a light twin (the select's arrow). New components must use tokens, never a hex value, to work in both themes. Platform brand tiles (YouTube red, Facebook blue) are the same in both.

## Shape and type

- Radii: 6 px menu items and status labels, 7 px controls (`--radius-field`), 10 px cards, menus and dialogs (`--radius-box`).
- Type: 20 px page titles, 14 px body, 13 px controls and card notes, 12 px labels. No capitals for headings.
- Space: 24 px between the page and the window's edge (`--page-gutter`; 16 px on a phone), 12 px between cards, 28 px between sections. Weights 400, 500 and 600 only.
- Focus: a 2 px `primary-hover` outline on `:focus-visible`; fields also get a 3 px translucent `primary` ring.

## Layout

- **All events** is the landing page (`#event-list`; no `event` in the address): a grid of cards (`.event-tile`, `event-list.ts`), one for each event, with its name, how many destinations it has and how many show each status label, worst first, in the cards' own words after a small dot (`statusCountsHtml`; none while bunryu has not reported). A card is tinted red or amber like a destination's, so an event in trouble is found without opening it. Admins get a dashed **New event** card at the end, and see this page even while it is empty. They also get a **History** button beside the page's title: it covers every event, so in the top bar it would be taken for the history of the open one. A card shows the event's date, and once it is over, when it will be removed. Cards are listed by date (`sortByDate` in `schedule.ts`): on now or coming, soonest first, then undated; finished ones are in their own group under them, headed **Over**. Someone with one event who cannot add another has nothing to choose, so they go straight into it, with no way back to offer (`resolveEvent`). An address naming an event that is gone falls back to this page. Someone with no event sees one note instead, which says to ask an admin to give their email access, and no bunryu badge (the server tells them nothing about bunryu, so it would read "not connected").
- **Event view** opens from a card, with **← All events** above the event's name; the browser's Back does the same. A head runs across the top (`.event-head`): the event's name and date, then a **Share** button and a `⋯` menu with History, Edit name and date, and Delete. Under it is bunryu's list-and-detail layout: on the left the input list (`All` first, then the event's inputs in its own order, each with how many of its destinations are red, amber and, in grey, off (`inputCountsHtml`), with no total and nothing beside an input where all is live, as in bunryu, and an **Add input** line at the end for its admins; they also rename, delete and drag to reorder there; the pen and bin show only when the pointer is over an input, and the bin asks for confirmation; the server refuses an input still in use, in plain words; a touch screen has **Edit inputs** instead, see "On a phone"). The selected input's destinations are on the right as a grid of cards (`.dest-card`; one column on a phone, more as the window widens; a card is never narrower than 18 rem, the least its status label and both links need to fit on one line; cards in a row share its height), each starting with the platform mark, then the name (the watch link, when the destination has one: it opens in a new tab, there is no separate Watch button) and a `⋯` menu (Copy name, Copy watch link, Copy Main stream URL and Copy Backup stream URL as they are, Copy Main and Copy Backup for bunryu, then Edit and Delete in red for those who may change it; `key-menu.ts`); under that one row with the status label (Live, Unstable, Problem...) and `Main` and `Backup` as plain words, each with a status dot before it (the input dot's colors: green running, amber unstable, red problem, grey off, not set up or not started yet; `describeSide` in `status-wording.ts`; hover the dot for its words, hover the word for the address; no dot without a fresh report or where there is no such link); under the row, what the status means, then the destination's remarks, cut short. The addresses themselves are never printed on a card, and there are no copy buttons on it: the `⋯` menu copies them. A link another destination of the event also uses turns its word red and adds an amber warning line on the card (`describeLinkClashes` in `search.ts`): "Main link is also used by “Channel 3” (Hindi). Each destination needs its own link." It checks the whole event, so a filter never hides a clash. One item is always chosen: the input in the URL, else `All`. Under `All` the cards are split into one section per input, in input order, each with a heading (status dot, input name, total, then the status counts in words) and, when that input is in trouble, its banner; an input with no destinations has no section. There is no table. Below 768 px the list becomes a row of chips above the cards. The choice is kept in the `input` URL parameter (none means `All`).
- **Top bar.** One slim bar (`#top-bar`, `#app-controls`) at the top on every screen size, and the only bar; "Saving" shows in it while a change is being sent. From the left: the logo and name, bunryu's state (dot and text; owners click it for bunryu settings; up to 640 px wide only the dot), **Admins** (admins only), a thin divider, then theme, refresh and the account button. Admins carries its name from 768 px up, because a shield alone means nothing to most people; below that it is a line of the account menu, with the theme. Theme and refresh stay icon-only, since their icons are universal. These are tools that open dialogs, not pages, so the bar is a toolbar, never tabs. The account button opens a small menu, always downward, with the signed-in email and Sign out (always shown; in the demo, which has no sign-in, it does nothing); any click elsewhere or Escape closes it (`controls.ts`).
- **Search.** A box above the cards (`#destination-search`, shown once the event has a destination) filters by anything a destination holds: name, input, notes, watch link, and the platform, stream key and full address of the main and the backup; every word typed must match, so pasting a stream key finds who uses it. It looks through the whole event, not just the chosen input, so a destination is found without knowing its input: while it is in use the results are grouped into input sections as under `All`, the input banner is hidden, and a line under the box says how many matched. Escape or the cross clears it, and it is cleared when another event is opened. **Add destination**, the one filled button on the page, ends the same row. Beside the search box, **Copy all** (`#copy-all-btn`, with a chevron and no tip) is a menu and not a button that copies: a mouse resting on it opens the same small menu as a card's "more" button, with Main and Backup, and the menu closes when the mouse leaves (`initCopyAllHover`); a tap or a key press opens and closes it. Choosing one copies the destinations the list shows as the JSON array bunryu's pipeline Paste takes (`bunryuOutputsJson` in `bunryu-outputs.ts`: name, both encodings as `copy`, address, watch link). Each choice says how many destinations it copies; one with no link on that side is left out.
- **Three adds, three places.** Add destination is the only filled (primary) button, because it is what most people come here to do, and it sits with the destinations. Add input and New event are quiet (`.add-row`) with their words, at the end of what they add to: a plain line in the input list, and a dashed outline after the events' cards. None is an icon alone. The event's `⋯` menu is the shared popup (`menu.ts`, the same one as a card's "more" and Copy all), and what it lists comes from the server's `can` (`event-menu.ts`); Delete is last and red, away from Edit.
- Every count of statuses comes from `countLabels` in `cards.ts`, which reads the label each card shows, so a count never disagrees with the cards. Labels on a card are `status-pill`; counts in words are `status-count`.

## On a phone

Everything works on a phone, and nothing depends on hover. The rules are at the end of `frontend/input.css`.

- **One page.** Up to 767 px wide, or 500 px high (a phone on its side), an event scrolls as one page instead of in panes. The top bar and the inputs stay: a row of chips when the phone is upright.
- **Sheets.** Dialogs (up to 640 px) and the shared popup menu (up to 767 px) rise from the foot of the screen, with the buttons in reach of a thumb. A menu then starts with the name of what it is about, and its backdrop takes the tap that closes it, so nothing underneath is pressed.
- **Add destination** (`#add-key-btn`) floats at the bottom right, in reach of a thumb, and steps aside while the search box is in use. **Copy all** is an icon beside the search box; the sheet it opens says its name.
- **Edit inputs** (`#inputs-modal`, the pen beside the chips; `inputs.ts`) is where a touch screen renames, deletes, adds and reorders inputs. An input is dragged by its grip, because a finger anywhere else on the list scrolls it. The up and down arrow keys move it too.
- **Reordering** uses pointer events (`drag-reorder.ts`), never the browser's `draggable`, which phones lack or mix up with scrolling.
- **Touch.** Controls are about 44 px high and fields have 16 px text, so the page does not zoom in. A hover style goes inside `@media (hover: hover)`, or it sticks after a tap; `:active` shows a press.
- **iPhone taps.** Safari there sends no click for a tap on something that does not listen for one, so `hearTapsEverywhere` (`dom.ts`) makes every part of the page listen.
- **Messages** (`showErrorAlert`, "Copied") go inside the open dialog, which would cover them otherwise (`putOnTop` in `dom.ts`).
- Nothing sits under a notch or the home bar (`env(safe-area-inset-*)`).

## Who it is for

Two audiences, two standards:

- **People who add and edit destinations** (editors, and anyone adding a key) may never have seen a stream key. Their screens (the Add a destination form, the cards, the input picker) use plain words, say what to do next, and explain errors in terms of the fix. No jargon without a one-line explanation.
- **Owners and admins** (sharing, event settings, bunryu settings) are technical and keep the compact, terse style.

Why the editors matter: the media team used to send links in a Google Sheet and often put a stream key where an address belonged, or the main link in the backup box. The form exists to make that mistake impossible, and the status colors exist so they can see for themselves whether an update reached bunryu and whether each output is live. See `GLOSSARY.md`.

## Status feedback

A row's color is only half the message. For an editor, a red or amber row must also say **what is probably wrong and what to try**, in plain words:

- The advice is Key Vault's own (`ADVICE_PATTERNS` in `status-wording.ts`), because bunryu's hints are for the streaming team. Say what to check in terms of the key and the platform, and who to tell. Never show FFmpeg or other encoder text, and keep the note simple: no buttons on it.
- An error note starts with a red cross, a warning note with an amber triangle, so trouble never reads as plain text (`keyNoteTextHtml`). The words themselves stay in the text color, because a paragraph in red is hard to read.
- Only trouble (red or amber) is written out on the card. Calm states (Live, Not set up yet, Not sending) put their explanation in the status label's hover text, so cards stay short. A label with hover text, the same for everyone, carries a small "i" so people know there is more to read. A trouble label has neither, since the card already says it.
- Show trouble on the card itself (`.dest-card`: the status label first, then the words under the name). A tip is only extra: a phone has no hover, and a tap is the only way to open one there.
- **Tips.** Every `title` in the markup is shown as one bubble of our own (`tips.ts`, `.tap-tip`), the same on a computer and a phone, never the browser’s tooltip: it opens a moment after a mouse rests on the element (buttons included), while a keyboard has it focused, or on a tap for an element that does nothing else. The first time a pointer reaches an element its `title` moves to `data-tip` so the browser shows nothing, and an icon button with no other name gets it as `aria-label`. No help cursor (the question mark) anywhere.
- Hovering a row gives owners and admins bunryu's own (redacted) report; everyone else gets the note.
- **Inputs.** A dot before each input in the list says whether its signal is arriving (`INPUT_LABELS` in `status-wording.ts`). An input in trouble gets a banner above its streams, and a failing stream under it says the platform is probably not the cause. A link in the wrong input is "Check input" and is said first, even when the stream runs. This depends on the input and pipeline having the same name; the pipeline of an event's only input may be named after the event instead.
- "Not set up yet" means bunryu does not have this link. Say so; it is how an editor learns an update has not landed. When bunryu has been silent for 3 minutes it is off: destinations it knew say "Not sending" in neutral colors, never Live or a problem, and the rest keep "Not set up yet", as in bunryu's last report.

## Who changed what

Each destination records who last **added** or **edited** it and when (`updated_by`, `updated_action`, `updated_at` on `keys`). The API writes them from the signed-in email and the server's clock on every add and edit (`lastEdit` in `operations.ts`); the browser cannot set them. A card does not print it: the card's `⋯` menu ends with it as a plain line (`lastEditText` in `cards.ts`), "Edited by ann@example.org, 18 Nov, 3:42 pm", which a tap can read as well as a hover. Destinations made before this was recorded show nothing. That stamp is only the last change. The full history (who changed what, and earlier versions of the event) is the admin-only **History**, below; editors and viewers do not see it. Everyone who can see a destination sees the email.

## History

Admin screens, so the wording is technical but clear. Two views over one log of changes (`changes` table; `history.ts` works a version out; see ADR 5):

- **History dialog** (`history.ts`, the History button on the All events page; `history-format.ts` has the words and grouping). A filter (all events, one event, deleted events, admins) over rows grouped under a heading for each day ("Today", "Yesterday", "Tue 17 Nov"). One row is one request: a person's initial in the avatar, their name (the part of the email before the @, the full address on hover), what they did in plain words, and the time. A change in an event that still exists is a button that opens that event's compare view; a change in a deleted event or to the admins is only text. Several changes by one person in one event within ten minutes fold into one row that opens to show each; a version restore is always a row of its own. "Deleted events" is the old trash list, with **Bring back event**. **Load older** pages by change id.
- **Compare view** (`compare.ts`; History in the event's `⋯` menu). It takes the place of the event's main area, and Close brings it back. A bar says whose change the version is after and what has changed since ("2 added, 1 deleted, 3 changed since"), with **Restore this version**. The version's destinations are the normal cards (`renderCard`) with no buttons and no bunryu colours, since how an output was doing then is not known. Marked: `Added since` (dashed), `Deleted since` (faded), `Changed since` with a list of the fields, old value beside the current one. An input or event name that changed says "now ...". Stream keys are dots with an eye button. **Only show differences** is on by default once a version has more than eight destinations. The timeline is on the right (under the bar on a phone): "Now", then the event's changes by day, then "Start of history", unless the event was created inside the history.
- A restore asks first, saying what will change, and its refusal (a rule has changed since) is shown in the view itself as a list, because a toast disappears too soon to read one.

## Add a destination

A guided form in four steps, numbered by CSS counters so a hidden step never leaves a gap:

1. **Name this stream.** Input, channel name (left empty on purpose, so the editor has to type one and it is never left as a generic "YouTube"). The watch link and notes are the last fields of the form, after the backup.
2. **Where are you streaming to?** Big platform tiles (`platform-tile`), not a dropdown. The hidden `#key-server-input` select still holds the value, so the save and validation code is unchanged.
3. **Get your stream key.** Shown once a platform is chosen: a "Where do I find this?" link beside the step title that opens the numbered guide for that platform (`PLATFORM_GUIDES` in `platform-guides.ts`) as a card over the form, so it takes no room until asked for, then the key box with a Paste button. A pasted full address is cut down to the key (`cleanStreamKeyInput` in the shared `platforms.ts`, which the server uses too).
4. **Backup** (optional, folded away). A note above it says what each platform does, because the backup was a common confusion: YouTube's backup uses the same key with a different server (added for you, nothing to fill in); Facebook's uses the same server with a different key (the box is shown); Instagram has none (nothing to fill in). The box is hidden for YouTube and Instagram.

Errors (`getStreamKeyProblem` and the checks in `saveKeyFormBtn`) say what to do, mark the field, and scroll to it. The message is in the dialog's foot, which stays in view, beside the button that was pressed. The platform guides name each platform's screens loosely and tell people they may look different, because those screens change; recheck the wording now and then.

## Share dialog

Editors add people here too, and only admins and owners change or remove them (`roles.ts`). It must work on a phone. It is a list, not a table: a table has fixed columns and pushed the role and the buttons off a phone's screen.

- One row per person (`.role-row`): an avatar with the email's first letter, the email, a role pill (`.role-pill-*`: owner and admin in the accent, editor plain, viewer outlined; the admins and owners come first, read only, with "see Admins") and what they can see ("All inputs", "Only English", or "Another input" for one the reader cannot open), then change and remove buttons. On a wide screen the email and the role line up as columns; on a phone the role sits under the email.
- **Add person** is a labelled button in the header. The new person's panel opens at the top of the list, so it is seen without scrolling. Changing a role opens the same panel in the row's place.
- The panel (`.role-edit`) has labelled fields (Email, Role, Can see, which offers only the inputs the person may give), one line on what the chosen role can do (`ROLE_HINTS`, which restates the user guide's "Who can do what"; the server still decides, see ADR 0003), and Cancel / Save. A bad or empty email says so under the fields. Enter in the email box saves.

## Components

`frontend/input.css` defines the component classes the templates use: `btn` (`-xs -sm -square -ghost -primary -accent -error`), `input`, `select`, `fieldset`, `fieldset-legend`, `label`, `modal` (`-box -action -backdrop`; the action row stays at the foot while a long form scrolls), `alert`, `card`, `popup` (the frame of every small menu), `menu`, `tabs`/`tab`, `table`, `loading`, `swap`, `link`. They are plain CSS in the `components` layer, so a Tailwind utility on the element (`w-full`, `hidden`) overrides them. Rules written outside a layer beat every utility; keep new component rules inside `@layer components`.
