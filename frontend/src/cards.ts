// The destination cards and the input list beside them, as HTML. Every function takes what it
// shows as parameters and returns a string: nothing here reads the page or the loaded data on
// its own, so each can be checked by calling it.

import {
  backupUrl,
  mainUrl,
} from "../../supabase/functions/_shared/platforms.ts";
import type { StatusReport } from "../../supabase/functions/_shared/status.ts";
import { formatWhen } from "./format.ts";
import { escapeHtml, iconSvg, safeUrl } from "./html.ts";
import { inputName, hasMissingInput } from "./model.ts";
import type { KeyItem, LoadedData } from "./model.ts";
import { describeLinkClashes } from "./search.ts";
import type { LinkClash } from "./search.ts";
import {
  INPUT_LABELS,
  describeInputBanner,
  describeKeyNote,
  describeSide,
  getInputStatus,
  getKeyDisplay,
  isTroubleNote,
} from "./status-wording.ts";
import type { KeyNote, SideDot } from "./status-wording.ts";

// What a card needs besides the destination itself.
export interface CardContext {
  data: LoadedData;
  report: StatusReport | null;
  nowMs: number;
}

// ===== Pieces =====

// The platform's logo, so a card is recognised at a glance. Other kinds get none.
const PLATFORM_LOGOS: Record<string, { name: string; svg: string }> = {
  yt: {
    name: "YouTube",
    // The play triangle, drawn about 35% larger than the other marks so it does not look lost.
    svg: '<path fill="currentColor" d="M8.28 6.6v10.8l9.45-5.4z" />',
  },
  fb: {
    name: "Facebook",
    svg: '<path fill="currentColor" d="M13.4 20v-7h2.3l.4-2.8h-2.7V8.5c0-.8.3-1.3 1.4-1.3h1.4V4.7c-.3 0-1.1-.1-2-.1-2.1 0-3.5 1.3-3.5 3.600v2.100H8.400V13h2.300v7z" />',
  },
  ig: {
    name: "Instagram",
    svg: '<rect x="5" y="5" width="14" height="14" rx="4" fill="none" stroke="currentColor" stroke-width="1.8" /><circle cx="12" cy="12" r="3.200" fill="none" stroke="currentColor" stroke-width="1.8" /><circle cx="16.200" cy="7.800" r="1" fill="currentColor" />',
  },
};

// Just the mark, for a place that draws its own box (the form's platform buttons).
export function platformMarkHtml(platform: string): string {
  const logo = PLATFORM_LOGOS[platform];
  if (!logo) return "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true">${logo.svg}</svg>`;
}

export function platformLogoHtml(platform: string): string {
  const logo = PLATFORM_LOGOS[platform];
  if (!logo) return "";
  return `<span class="platform-logo platform-logo-${escapeHtml(platform)}" title="${escapeHtml(logo.name)}" role="img" aria-label="${escapeHtml(logo.name)}">${platformMarkHtml(platform)}</span>`;
}

// Who last added or edited a destination, and when. Nothing for one made before this was
// recorded, or one still being saved.
export function lastEditText(
  key: Partial<Pick<KeyItem, "updatedBy" | "updatedAction" | "updatedAt">>,
): string {
  const when = key.updatedBy ? formatWhen(key.updatedAt ?? "") : "";
  if (!when) return "";
  const label = key.updatedAction === "added" ? "Added" : "Edited";
  return `${label} by ${key.updatedBy}, ${when}`;
}

function renderClashWarning(clash: LinkClash): string {
  return `<p class="dest-card-warning" role="alert">${iconSvg("warning", "h-3.5 w-3.5 shrink-0")}<span>${escapeHtml(clash.text)} Each destination needs its own link.</span></p>`;
}

// "Main" or "Backup" as a plain word with a status dot before it. The address itself is not
// shown: its tip shows it, and the card's menu copies it. A link used by another destination
// too is red.
function renderLinkChip({
  label,
  value,
  duplicate = false,
  dot = null,
}: {
  label: string;
  value: string;
  duplicate?: boolean;
  dot?: SideDot | null;
}): string {
  if (!value) return "";
  // Whether this stream is on: the same dot as an input's, before the word.
  const dotHtml = dot
    ? `<span class="input-dot input-dot-${dot.state} mr-1.5" title="${escapeHtml(
        dot.from
          ? `${dot.label}
${dot.from}`
          : dot.label,
      )}" role="img" aria-label="${escapeHtml(dot.from ? `${dot.label}. ${dot.from}` : dot.label)}"></span>`
    : "";
  const title = duplicate
    ? `${value}\nAlso used by another destination`
    : value;
  return `<span class="dest-link">${dotHtml}<span class="dest-link-name ${duplicate ? "text-error" : ""}" title="${escapeHtml(title)}">${escapeHtml(label)}</span></span>`;
}

// The card's name. With a watch link (the viewers' web page for the stream) the name is that
// link and opens it in a new tab, so there is no separate Watch button; without one it is text.
function renderCardName(key: KeyItem, watchUrl: string): string {
  const name = escapeHtml(key.name || "(unnamed)");
  if (!watchUrl) {
    return `<h4 class="dest-card-name" title="${escapeHtml(key.name)}">${name}</h4>`;
  }
  return `<h4 class="dest-card-name"><a href="${escapeHtml(watchUrl)}" class="dest-card-name-link" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(`${key.name || "(unnamed)"}, watch link, opens in a new tab`)}"><span class="truncate">${name}</span>${iconSvg("external", "h-3 w-3 shrink-0")}</a></h4>`;
}

// The coloured label at the start of a card's second row: Live, Unstable, Problem, Not set up yet...
// A calm label explains itself in a tip, the same for everyone, and a small "i" says so. Trouble
// is already written under the label, so its label has no tip and no "i".
export function keyStatusPillHtml(
  note: KeyNote | null,
  isPending = false,
): string {
  if (isPending) return '<span class="status-pill status-none">Saving</span>';
  if (!note) return "";
  const hover = isTroubleNote(note)
    ? ""
    : [note.detail, note.text].filter(Boolean).join(" ");
  const title = hover
    ? ` title="${escapeHtml(note.detail ? `${note.label} ${hover}` : hover)}"`
    : "";
  const hint = hover ? iconSvg("info", "status-pill-hint") : "";
  return `<span class="status-pill status-${note.state}${hover ? " status-pill-has-hint" : ""}"${title}>${escapeHtml(note.label)}${hint}</span>`;
}

// What the status means and what to try, in a sentence under the status label. Trouble reads as
// trouble: red with a cross for an error, amber with a triangle for a warning.
export function keyNoteTextHtml(note: KeyNote | null): string {
  if (!note || !isTroubleNote(note) || !note.text) return "";
  const icon =
    note.state === "error"
      ? iconSvg("error", "h-4 w-4 shrink-0")
      : note.state === "warning"
        ? iconSvg("warning", "h-4 w-4 shrink-0")
        : "";
  const tone = icon ? ` dest-card-note-${note.state}` : "";
  return `<p class="dest-card-note${tone}">${icon}<span class="dest-card-note-text">${escapeHtml(note.text)}</span></p>`;
}

// ===== Counts =====

// Worst first, so trouble is read before anything else.
const STATE_ORDER: KeyNote["state"][] = [
  "error",
  "warning",
  "running",
  "stopped",
  "none",
];

export interface LabelCount {
  state: KeyNote["state"];
  label: string;
  count: number;
}

// How many destinations show each status label on their own card, so a count never disagrees
// with the cards it counts. None while nothing can be said (no report from bunryu).
export function countLabels(keys: KeyItem[], ctx: CardContext): LabelCount[] {
  const counts = new Map<string, LabelCount>();
  for (const key of keys) {
    const note = describeKeyNote(
      key,
      ctx.report,
      ctx.nowMs,
      inputName(ctx.data, key.input),
    );
    if (!note) continue;
    const seen = counts.get(note.label);
    if (seen) seen.count++;
    else
      counts.set(note.label, {
        state: note.state,
        label: note.label,
        count: 1,
      });
  }
  return [...counts.values()].toSorted(
    (a, b) => STATE_ORDER.indexOf(a.state) - STATE_ORDER.indexOf(b.state),
  );
}

// The counts in words, each after a dot in its colour: "2 Problem", "1 Live".
export function statusCountsHtml(counts: LabelCount[]): string {
  return counts
    .map(
      (c) =>
        `<span class="status-count"><span class="status-count-dot status-count-${c.state}" aria-hidden="true"></span><span>${c.count} ${escapeHtml(c.label)}</span></span>`,
    )
    .join("");
}

// ===== The input list and its banners =====

// Beside an input's name, how many of its destinations are not simply live: red, amber, and grey
// for those that are off (not started, not sending or not set up yet). Like bunryu's list, it has no total.
const INPUT_COUNTS: { pill: string; states: KeyNote["state"][] }[] = [
  { pill: "error", states: ["error"] },
  { pill: "warning", states: ["warning"] },
  { pill: "none", states: ["stopped", "none"] },
];

export function inputCountsHtml(keys: KeyItem[], ctx: CardContext): string {
  const counts = countLabels(keys, ctx);
  return INPUT_COUNTS.map(({ pill, states }) => {
    const found = counts.filter((c) => states.includes(c.state));
    const total = found.reduce((sum, c) => sum + c.count, 0);
    if (total === 0) return "";
    const words = found.map((c) => `${c.count} ${c.label}`).join(", ");
    return `<span class="status-pill status-${pill}" title="${escapeHtml(words)}">${total}</span>`;
  }).join("");
}

// A small coloured dot before an input's name: whether its signal is arriving.
export function inputDotHtml(
  inputId: string,
  report: StatusReport | null,
  nowMs = Date.now(),
): string {
  const input = getInputStatus(inputId, report, nowMs);
  if (!input) return "";
  const label = `Input: ${INPUT_LABELS[input.status] || input.status}`;
  return `<span class="input-dot input-dot-${input.status}" title="${escapeHtml(label)}" role="img" aria-label="${escapeHtml(label)}"></span>`;
}

// An input's name, in red with a cross when the input no longer exists.
export function inputLabelHtml(data: LoadedData, id: string): string {
  if (!hasMissingInput(data, id)) return escapeHtml(inputName(data, id));
  return `
        <span class="text-error inline-flex items-center justify-center gap-1" title="Input not found">
            ${iconSvg("error", "h-4 w-4")}
            <span>${escapeHtml(id)}</span>
        </span>
    `;
}

export function inputBannerInnerHtml(info: {
  state: string;
  label: string;
  text: string;
}): string {
  return `<span class="status-pill status-${info.state}">${escapeHtml(info.label)}</span><span>${escapeHtml(info.text)}</span>`;
}

// The words for an input in trouble, or null while it is fine or bunryu is not reporting.
export function bannerFor(ctx: CardContext, inputId: string) {
  return inputId
    ? describeInputBanner(
        inputId,
        inputName(ctx.data, inputId),
        ctx.report,
        ctx.nowMs,
      )
    : null;
}

// ===== A card =====

// A card: the platform, the name and its "more" button on top, then one row with the status label
// and the links' status dots, then what the status means, and the remarks.
export function renderCard(
  key: KeyItem,
  eventKeys: KeyItem[],
  ctx: CardContext,
): string {
  const { data, report, nowMs } = ctx;
  const { tint } = getKeyDisplay(key, report, nowMs);
  const isPending = Boolean(key.pending);
  const note = isPending
    ? null
    : describeKeyNote(key, report, nowMs, inputName(data, key.input));
  // A link another destination of this event also uses, found across the whole event so a
  // filter never hides a clash.
  const clashes = isPending
    ? []
    : describeLinkClashes(key, eventKeys, (id) => inputName(data, id));
  const clashing = (label: "Main" | "Backup") =>
    clashes.some((clash) => clash.labels.includes(label));
  // "Main" and "Backup" as words with their status dots (hover for the address), after the
  // status label; the watch link is the card's name, up in the head.
  const linksHtml = [
    renderLinkChip({
      label: "Main",
      value: mainUrl(key),
      duplicate: clashing("Main"),
      dot: isPending ? null : describeSide(key, "main", report, nowMs),
    }),
    renderLinkChip({
      label: "Backup",
      value: backupUrl(key),
      duplicate: clashing("Backup"),
      dot: isPending ? null : describeSide(key, "backup", report, nowMs),
    }),
  ].join("");
  const remarksHtml = key.remarks
    ? `<p class="dest-card-remarks" title="${escapeHtml(key.remarks)}">${escapeHtml(key.remarks)}</p>`
    : "";
  // The "more" button opens the menu that copies, edits and deletes. A card still being saved
  // has a spinner in its place.
  const moreButton = isPending
    ? '<span class="loading loading-dots loading-xs shrink-0" role="status" aria-label="Saving"></span>'
    : `<button type="button" class="btn btn-ghost btn-square btn-xs shrink-0" title="More options" aria-label="More options" aria-haspopup="menu" data-action="show-key-menu">${iconSvg("more")}</button>`;
  return `
                <article class="dest-card ${tint}" data-key-id="${escapeHtml(key.id)}">
                    <div class="dest-card-head">
                        ${platformLogoHtml(key.platform)}
                        ${renderCardName(key, safeUrl(key.link))}
                        ${moreButton}
                    </div>
                    <div class="dest-card-links">
                        ${keyStatusPillHtml(note, isPending)}
                        ${linksHtml}
                    </div>
                    ${keyNoteTextHtml(note)}
                    ${clashes.map(renderClashWarning).join("")}
                    ${remarksHtml}
                </article>`;
}

// Under All, or in a search, the destinations come from several inputs: one section per input,
// in the inputs' own order, each with its name and how many it holds. With a single input chosen
// there is nothing to separate, so its cards are shown as they are.
export function renderDestinationList(
  keys: KeyItem[],
  eventKeys: KeyItem[],
  grouped: boolean,
  ctx: CardContext,
): string {
  const cards = keys.map((key) => ({
    input: key.input,
    key,
    card: renderCard(key, eventKeys, ctx),
  }));
  if (!grouped)
    return `<div class="dest-grid">${cards.map((c) => c.card).join("")}</div>`;

  const sections: { input: string; cards: string[]; keys: KeyItem[] }[] = [];
  for (const { input, key, card } of cards) {
    const last = sections[sections.length - 1];
    if (last && last.input === input) {
      last.cards.push(card);
      last.keys.push(key);
    } else sections.push({ input, cards: [card], keys: [key] });
  }
  return sections
    .map(({ input, cards: inputCards, keys: inputKeys }) => {
      // An input in trouble says so at the top of its own section, as it does when chosen.
      const info = bannerFor(ctx, input);
      const banner = info
        ? `<div class="input-banner input-banner-${info.state}" role="status">${inputBannerInnerHtml(info)}</div>`
        : "";
      return `
        <section class="dest-section" data-input-id="${escapeHtml(input)}">
            <h3 class="dest-section-head">
                ${inputDotHtml(input, ctx.report, ctx.nowMs)}
                <span class="dest-section-name">${inputLabelHtml(ctx.data, input)}</span>
                <span class="dest-section-count">${inputCards.length}</span>
                <span class="dest-section-states">${statusCountsHtml(countLabels(inputKeys, ctx))}</span>
            </h3>
            ${banner}
            <div class="dest-grid">${inputCards.join("")}</div>
        </section>`;
    })
    .join("");
}
