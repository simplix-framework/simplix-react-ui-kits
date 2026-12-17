import type { RecordValue } from "./record-value";

/** Where a column's value goes on a row drawn as a card. */
export type CardPlace = "badges" | "lines" | "hidden";

/** What a card draws below its title: the badges in one row, then the labelled values in a grid. */
export interface CardLayout<K> {
  readonly badges: readonly { readonly key: K; readonly value: RecordValue }[];
  readonly lines: readonly { readonly key: K; readonly header: string; readonly value: RecordValue; readonly wide: boolean }[];
}

/**
 * The columns of a card's labelled grid: a label column as wide as its longest label up to
 * `--console-card-label-max`, then the value, once for a card too narrow for two cells to a row and
 * twice for one that holds both. A label is read out of the card's own lines, so a long one
 * ("Monthly budget", "기간당 크레딧") keeps one line without a fixed measure, and the values still
 * stand in one column down the card.
 */
export const CARD_LINES_GRID = [
  "grid-cols-[fit-content(var(--console-card-label-max))_minmax(0,1fr)]",
  "@sm:grid-cols-[fit-content(var(--console-card-label-max))_minmax(0,1fr)_fit-content(var(--console-card-label-max))_minmax(0,1fr)]",
].join(" ");

/** Where a wide line's value stands: across the cells the second labelled pair would take. */
export const CARD_LINE_WIDE_VALUE = "@sm:col-span-3";

/** Characters past which a labelled value takes the card's full width rather than a grid cell. */
export const CARD_WIDE_TEXT = 14;

/** The text a value shows, for judging its length. */
export const textOf = (value: RecordValue): string => {
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (!value || typeof value !== "object") return "";
  if ("link" in value) return value.link;
  if ("gone" in value) return value.gone.name;
  if ("text" in value) return value.text;
  if ("figure" in value) return value.figure;
  if ("excerpt" in value) return value.excerpt;
  if ("phone" in value) return value.phone;
  if ("meter" in value) return value.meter.text ?? "";
  if ("lines" in value) return value.lines.map(textOf).join(", ");
  return "";
};

/** Whether a value draws nothing. */
export const isEmpty = (value: RecordValue) => value === null || value === undefined || value === "";
/** Whether a value draws as badges, which say what they are without a label. */
export const isBadge = (value: RecordValue) => typeof value === "object" && value !== null && ("badges" in value || ("badge" in value && !("text" in value)));

/**
 * Names the badges of a card's row that would read alike: a badge whose label another badge of the
 * row also reads takes its column's header before the label (「판정 경고」 · 「매치 조치 경고」), since
 * the row draws no labels and two 「경고」 side by side do not say which is which. Every other badge
 * keeps its own label, which says what it is.
 */
function namedAlike<K>(badges: readonly { readonly key: K; readonly header: string; readonly value: RecordValue }[]): { key: K; value: RecordValue }[] {
  // A value that is one badge alone; a text with a badge beside it is drawn as a labelled line.
  const single = (value: RecordValue) => (typeof value === "object" && value !== null && "badge" in value && value.badge && !("text" in value) ? value.badge : undefined);
  const labels = badges.flatMap(({ value }) => {
    const badge = single(value);
    return badge ? [badge.label] : typeof value === "object" && value !== null && "badges" in value ? value.badges.map((one) => one.label) : [];
  });
  return badges.map(({ key, header, value }) => {
    const badge = single(value);
    if (!badge || labels.filter((label) => label === badge.label).length < 2) return { key, value };
    return { key, value: { ...(value as object), badge: { ...badge, label: `${header} ${badge.label}` } } as RecordValue };
  });
}

/**
 * Splits a row's values for its card. A value drawn as badges says what it is by itself, so it
 * joins one unlabelled row under the title, named by its column only where two badges of the row
 * would read alike; any other value keeps its label and takes a cell of a
 * two-column grid, or the grid's full width when its text would wrap in a cell. An empty value
 * is left out, so a card is as tall as what the row has, unless its column is kept (`keep`, a
 * column some other card fills): then it holds its cell empty, so every label stands in the same
 * cell down the list. A column may name its place instead.
 *
 * <p>A column that says whether it is wide keeps that width on every card, so the same label
 * stands in the same cell down the list whatever one row's value measures ({@link wideColumns}).
 *
 * @param columns the columns after the title column, with each one's value for the row
 */
export function cardLayout<K>(
  columns: readonly { readonly key: K; readonly header: string; readonly value: RecordValue; readonly place?: CardPlace; readonly wide?: boolean; readonly keep?: boolean }[],
): CardLayout<K> {
  const badges: { key: K; header: string; value: RecordValue }[] = [];
  const lines: { key: K; header: string; value: RecordValue; wide: boolean }[] = [];
  for (const column of columns) {
    if (column.place === "hidden") continue;
    if (isEmpty(column.value)) {
      if (column.keep && (column.place ?? "lines") === "lines") lines.push({ key: column.key, header: column.header, value: null, wide: column.wide ?? false });
      continue;
    }
    const place = column.place ?? (isBadge(column.value) ? "badges" : "lines");
    if (place === "badges") badges.push({ key: column.key, header: column.header, value: column.value });
    else lines.push({ key: column.key, header: column.header, value: column.value, wide: column.wide ?? textOf(column.value).length > CARD_WIDE_TEXT });
  }
  return { badges: namedAlike(badges), lines };
}

/**
 * The columns whose value is too long for a grid cell on any of the rows, so a list's cards give
 * those columns the full width on every card rather than only on the rows where they run long.
 *
 * @param keys the columns after the title column
 * @param rows the rows the cards draw
 * @param value each row's value for a column
 */
export function wideColumns<K, Row>(keys: readonly K[], rows: readonly Row[], value: (key: K, row: Row) => RecordValue): ReadonlySet<K> {
  return new Set(keys.filter((key) => rows.some((row) => textOf(value(key, row)).length > CARD_WIDE_TEXT)));
}

/** Characters up to which every labelled value of a list counts as short enough to sit in one line. */
export const CARD_PACKED_TEXT = 12;
/** Labelled values past which a card keeps its grid even when each is short. */
export const CARD_PACKED_LINES = 3;

/**
 * Whether a list's cards set their labelled values in one line packed from the left (「개정 4 ·
 * 게시일 2026-10-14」) rather than in the two-column grid, whose cells would carry two short values
 * to the card's two ends. Decided over the page's rows, as {@link wideColumns} is, so every card of
 * the list is set the same way.
 *
 * @param keys the columns drawn as labelled values
 * @param rows the rows the cards draw
 * @param value each row's value for a column
 */
export function packedLines<K, Row>(keys: readonly K[], rows: readonly Row[], value: (key: K, row: Row) => RecordValue): boolean {
  if (keys.length === 0 || keys.length > CARD_PACKED_LINES) return false;
  return rows.every((row) => keys.every((key) => textOf(value(key, row)).length <= CARD_PACKED_TEXT));
}

/**
 * The labelled columns whose cell every card of the page keeps, so a label never moves from one
 * card to the next and the cards are as tall as one another.
 *
 * <p>A column is kept when some card of the page fills it. A column no card fills is left out of
 * every card, since a line drawn as a dash on each card says nothing. A column that asks to be kept
 * (`always`) holds its cell even then, for a page whose cards must keep one height whatever the
 * data: its line reads as a dash until a card has a value.
 *
 * @param keys the columns after the title column
 * @param rows the rows the cards draw
 * @param value each row's value for a column
 * @param badgesInLines whether the cards draw badge values as labelled lines too (a list inside a record)
 * @param always the columns that keep their cell whether or not a card fills it
 */
export function keptColumns<K, Row>(keys: readonly K[], rows: readonly Row[], value: (key: K, row: Row) => RecordValue, badgesInLines = false, always: readonly K[] = []): ReadonlySet<K> {
  // A column of badges joins the unlabelled badge row, which keeps no cells, unless the card draws every value labelled.
  const filled = keys.filter((key) => rows.some((row) => { const v = value(key, row); return !isEmpty(v) && (badgesInLines || !isBadge(v)); }));
  return new Set([...filled, ...always]);
}
