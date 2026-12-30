import { useRef, type MouseEvent, type ReactNode } from "react";
import { Button, EmptyValue, Flex, PhoneCell, StatusBadge, Text, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger, useRouter, type StatusTone, DetailFields } from "@simplix-react/ui";
import { CheckIcon, Trash2Icon, XIcon } from "lucide-react";

import { useTranslation } from "@simplix-react/i18n/react";
import { partAttributes, slotAttributes } from "@simplix-react/ui/design";
import { PlateViewer } from "@simplix-react/ui/plate-viewer";

import { AttachmentFile } from "../attachment/attachment-file";
import type { AttachmentAddress } from "../attachment/attachment-viewer";
import { AttachmentPicture } from "../attachment/attachment-picture";
import { AttachmentThumbnail, PictureThumbnail, type ThumbnailSize } from "../attachment/attachment-thumbnail";
import { useConsoleReferences } from "../identity/console-product";
import { InitialsAvatar } from "../identity/initials-avatar";
import { PeekTriggerButton } from "../layout/detail-peek-dialog";
import { MonoBlock } from "../notice/mono-block";
import { noticeBoxStyle } from "../notice/notice-box.style";

import { isPlace, type RecordPlace } from "./record-place";
import { MarkdownBlock } from "./record-markdown";
import { RecordExcerpt } from "./record-excerpt";
import { useReferenceState } from "./reference-state";
import { RecordMeter, type RecordMeterValue } from "./record-meter";
import { recordFigureStyle } from "./record-excerpt.style";
import { recordBadgeHueStyle, recordBadgesStyle, recordCodeDisplayStyle, recordIconTileStyle, recordLinesStyle, recordMarkStyle, recordProseBlockStyle, recordReferenceStyle, recordValueIconStyle } from "./record-value.style";
import { PACKAGE_NAMESPACE } from "./locales";
import { useOverflows } from "./use-overflows";
import type { FigureSign } from "./record-figure";

/** A badge a value is drawn as: a standing, a role, a period. */
export interface RecordBadge {
  readonly label: string;
  readonly tone?: StatusTone;
  /**
   * Draws the badge as a round mark in its tone, a check or a cross, with the label kept as the
   * mark's accessible name: a boolean drawn by a product that chose marks (`ConsoleProduct.booleans`).
   */
  readonly mark?: "check" | "cross";
  /**
   * A category hue the badge is drawn in, in place of its tone's colours: for what tells kinds apart
   * (a building, a floor, a zone) rather than a state. A badge without one keeps its tone.
   */
  readonly hue?: RecordHue;
}

/** A category hue: a soft ground and a strong ink a badge or an icon tile is drawn in, for kinds, never states. */
export type RecordHue = "blue" | "violet" | "green" | "amber" | "rose" | "slate";

/**
 * What one cell or one detail field shows, declared rather than drawn.
 *
 * <p>Text, or an identifier drawn as code; text over a quieter second line; one or more badges; the name of another record. Nothing
 * is the kit's empty mark, so a screen never draws its own placeholder.
 */
export { isPlace, type RecordPlace } from "./record-place";

/** A stored file a detail offers to open. */
export interface RecordFileValue {
  readonly address: AttachmentAddress;
  /** The words of the button (「문서 보기」). */
  readonly label: string;
  /** The viewer's title, which names the file to the reader. */
  readonly title: string;
  /** The name the file is saved under. */
  readonly downloadName?: string;
  /** Off for a file the reader may read here and not take away. */
  readonly allowDownload?: boolean;
  /**
   * The record states the file's stored name, its size and its description beside the button, read
   * from the list of the file's group when the value is drawn. `false` draws the button alone and
   * reads nothing until it is pressed.
   */
  readonly facts?: false;
}

/** A stored picture a record shows: where it lives, and what it shows for a reader who cannot see it. */
export type RecordImageValue = (
  | {
      readonly address: AttachmentAddress;
      /**
       * What the picture is (「문항 이미지」). With it the picture is a button named by it, which opens the
       * stored file whole in the viewer: for a picture whose detail is what the reader came to check.
       */
      readonly opens?: string;
    }
  | {
      /** An address the browser reads by itself, issued by the server for this reader. */
      readonly src: string;
    }
) & {
  readonly alt?: string;
  /** The edge of its box: a row (`sm`), a record (`md`, the default), or a picture that is the record's evidence (`lg`). */
  readonly size?: ThumbnailSize;
};

export type RecordValue =
  | string
  | number
  | null
  | undefined
  | {
      readonly text: string;
      readonly sub?: string;
      readonly badge?: RecordBadge;
      /**
       * Draws the text in the muted ink: a word that stands where a name or a value would, and is
       * none (「협력사 전체」 where a grant names no person). Without it the word reads as one more
       * name in the column. A text drawn as code or as a block keeps its own ink.
       */
      readonly muted?: boolean;
      /**
       * Shown when the text is pointed at: a name cut by its column in full, or the key a name was
       * read for. A touch screen and a keyboard do not reach it, so nothing is said here alone.
       */
      readonly title?: string;
      /** Draws the person the text names beside it, tinted by this seed (their id). */
      readonly avatar?: string;
      /**
       * The text is an identifier the reader may type or compare (a code, a setting key), drawn in
       * the monospaced face so it reads as one rather than as a sentence.
       *
       * <p>`"display"`: a short code a person reads off the screen to type on another device (a
       * kiosk's registration code), drawn large and letter-spaced in the monospaced face so it can be
       * read at a distance and each character told apart.
       */
      readonly code?: boolean | "display";
      /**
       * The text is drawn as a block of its own that keeps its line breaks and scrolls inside.
       *
       * <p>`true`: a machine value of several lines (a stored payload as indented JSON), drawn as a
       * scrolling monospaced block, split at any character and selected whole by one press, for
       * comparing and copying it whole.
       *
       * <p>`"prose"`: a long text a person reads (a statute, a stored policy), drawn in the body face
       * at the body size, its lines wrapped between words, in a box about 60% of the window's height
       * that scrolls inside; its text is selected as ordinary text, so one sentence can be copied. The
       * text is a text node, never read as markup. In a detail field the box is a region named by the
       * field's label, and it takes the keyboard to scroll while the text overflows it.
       *
       * <p>`"markdown"`: a document a person reads, written in Markdown (a stored standard), drawn
       * formatted in the prose block's frame: headings, paragraphs, bullet and numbered lists, bold,
       * italic, inline code, code blocks, block quotes, rules, links and GFM tables, each table
       * scrolling sideways inside its own container, which is named by the heading before it. The
       * headings sit below the record's own level-4 title: `#` is a level-5 heading, `##` and deeper
       * level 6, each sized by its depth below the page's headings. Nothing is written as HTML: HTML
       * in the text is shown as the text it is, an image as its alternative text, and only an
       * `http`, `https` or `mailto` address becomes a link, opening outside. Column alignment,
       * strikethrough, task lists, footnotes and bare addresses as links are not read; their source
       * shows as written.
       */
      readonly block?: boolean | "prose" | "markdown";
      /** A small glyph drawn before the text, hidden from assistive technology: what kind of thing the text names. */
      readonly icon?: ReactNode;
      /** Draws {@link icon} as a tile in this category hue (the kind's own colour) instead of a muted glyph. */
      readonly iconHue?: RecordHue;
    }
  | { readonly badge: RecordBadge }
  | {
      readonly badges: readonly RecordBadge[];
      /**
       * The most badges drawn. The rest fold into one `+N` badge that names them when it is pointed
       * at or focused, so a cell of many values (the channels a type allows) keeps one line. Absent,
       * every badge is drawn and they wrap. The text of the value still names every badge.
       */
      readonly limit?: number;
    }
  /**
   * A place on the map, by its coordinates: drawn as a small map with a marker on it. Coordinates
   * of zero and zero are no place, and draw as no value.
   */
  | { readonly place: RecordPlace }
  /**
   * An amount compared down a column: drawn in figures that line up, tinted by its sign where it
   * is a ledger amount (a credit green, a debit red), the sign also written out.
   */
  | { readonly figure: string; readonly sign?: FigureSign }
  /**
   * A machine message (an error, an error code): its first line in the monospaced face, with a
   * copy control and a control that shows it whole.
   */
  | { readonly excerpt: string }
  /**
   * A phone number as it is stored, with its calling code: drawn with the flag of its country in
   * that country's own notation, or in the international one where the country is not known.
   */
  | { readonly phone: string }
  /** A spent-of-limit reading, drawn as a bar coloured by how near the limit it stands. */
  | { readonly meter: RecordMeterValue }
  /** A formatted document, as the editor stored it: drawn formatted, read-only. */
  | { readonly rich: string }
  /**
   * A stored file of the record: a button that opens it in the viewer, read when it opens, and
   * beside it the file's stored name, size and description.
   */
  | { readonly file: RecordFileValue }
  /** A stored picture of the record, drawn small and read when it is drawn. */
  | { readonly image: RecordImageValue }
  /**
   * Several values of one field, one a line, each drawn as its own kind is: the records a record
   * names (the documents a rule requires), each a reference that opens. None is no value.
   */
  | { readonly lines: readonly RecordValue[] }
  /**
   * The name of another record. It is drawn in body colour: a name that carries no way to open its
   * record must not look pressable, and inside a clickable row it would compete with the row press.
   * With `onClick` or `href` it is drawn as a link that opens that record; the press does not reach
   * the row beneath it.
   */
  | {
      readonly link: string;
      readonly onClick?: () => void;
      readonly href?: string;
      /**
       * What the press opens, where the link's own text does not say it (a row led by its date): the
       * control is named by it for a screen reader. Absent, the control is named by the text.
       */
      readonly opens?: string;
      readonly badge?: RecordBadge;
      /** Draws the person the name names beside it, tinted by this seed (their id). */
      readonly avatar?: string;
      /** A quieter second line under the name, such as the kind of record. */
      readonly sub?: string;
      /**
       * Asks whether the record still exists before anybody presses it: while the answer is on its
       * way the name stays the link it is, and a record that is gone or unreadable is drawn as `gone`.
       */
      readonly check?: RecordReferenceCheck;
      /**
       * The name is an identifier the reader may type or compare (a provider's transaction), drawn in
       * the monospaced face like a text value marked `code`, whether or not it is a link.
       */
      readonly code?: boolean;
    }
  /**
   * The name of another record that can no longer be opened: it was deleted, or the reader may not
   * see it. The name stays as plain text (never a link: no pointer, no hover, no focus stop) and
   * `title` explains it on hover. A deleted record's is in the muted ink, followed by a small muted
   * bin; one the reader may not see is drawn as any other value, since the value itself is not hidden.
   */
  | { readonly gone: RecordGone };

/**
 * A reference whose record cannot be opened; `badge` and `title` are written by the caller in the
 * reader's language. `badge` is the accessible name of the icon drawn after a deleted record's name (no badge is drawn).
 */
export interface RecordGone {
  /** The name the record had, kept as it was recorded. */
  readonly name: string;
  /** Why it cannot be opened: the record no longer exists, or the reader has no access to it. */
  readonly reason: "deleted" | "unavailable";
  readonly badge: string;
  readonly title: string;
  /** Draws a muted avatar of the name beside it, seeded by this (the record's id). */
  readonly avatar?: string;
  /** A quieter second line under the name; the reference builder leaves it out of a gone person. */
  readonly sub?: string;
}

/** What a reference asks before it is drawn as a link: its kind, its id, and how it reads when gone. */
export interface RecordReferenceCheck {
  /** The referenced entity's name, whose registered lookup answers (`registerReferenceLookup`). */
  readonly kind: string;
  readonly id: string;
  readonly gone: { readonly deleted: RecordGone; readonly unavailable: RecordGone };
}

/** A reference drawn once its record's existence is known: gone when it is, the link otherwise. */
function CheckedReference({ value }: { readonly value: Extract<RecordValue, { link: string }> }): ReactNode {
  const { check, ...link } = value;
  const state = useReferenceState(check?.kind, check?.id);
  if (check && (state === "deleted" || state === "unavailable")) return <RecordValueView value={{ gone: check.gone[state] }} />;
  return <RecordValueView value={link} />;
}

/**
 * The text a copy control puts on the clipboard for a value, or `undefined` where the value has no
 * text to carry: a string or a number as written, the text of a value drawn as text or code, and a
 * machine message whole. A badge, a figure and a meter are read, not carried.
 *
 * @param value what a detail field draws
 */
export function copyTextOf(value: RecordValue): string | undefined {
  if (typeof value === "string") return value === "" ? undefined : value;
  if (typeof value === "number") return String(value);
  if (value === null || value === undefined) return undefined;
  if ("text" in value) return value.text === "" ? undefined : value.text;
  if ("excerpt" in value) return value.excerpt === "" ? undefined : value.excerpt;
  if ("phone" in value) return value.phone === "" ? undefined : value.phone;
  return undefined;
}

/**
 * A value's text inside the flex rows that hold it: the text takes the width the row leaves it
 * and ends in an ellipsis where its container keeps one line (`white-space` is inherited, so a
 * wrapping container still wraps it). A text node that is a flex item is blockified, so the
 * `text-overflow` of the cell around it never reaches it and a long value is cut mid-word without
 * a mark.
 */
const TEXT_FITS = "min-w-0 overflow-clip text-ellipsis";

/**
 * A text and its badge in a column that wraps: a badge the row has no room for goes under the text. A badge never
 * breaks its own words, so beside a text it was cut at the edge of the column.
 */
const BADGE_WRAPS = "in-data-[record-cell=wrap]:flex-wrap";

/**
 * A linked name in a record's field, which wraps as the text of the field does. A button keeps its words on
 * one line, so a long name ran out of the record, where a list's cell cuts it with an ellipsis. An address holds no
 * space to break at: `wrap-anywhere` counts in the narrowest width the button's text asks for and `break-words` does
 * not, under which a long address stood over the field's name and past the record's edge on a phone.
 */
const LINK_WRAPS =
  "in-[[data-slot=field-detail-value]]:min-w-0 in-[[data-slot=field-detail-value]]:max-w-full in-[[data-slot=field-detail-value]]:shrink in-[[data-slot=field-detail-value]]:text-start in-[[data-slot=field-detail-value]]:whitespace-normal in-[[data-slot=field-detail-value]]:wrap-anywhere";

/**
 * A long text read as prose, on the verbatim block's surface: a region named by the field's label,
 * focusable while its text overflows so the keyboard can scroll it, and not a tab stop otherwise.
 */
function ProseBlock({ text, label, title }: { readonly text: string; readonly label?: string; readonly title?: string }): ReactNode {
  const ref = useRef<HTMLDivElement | null>(null);
  const overflow = useOverflows(ref, text);
  return (
    <div
      ref={ref}
      title={title}
      {...(label ? { role: "region", "aria-label": label } : {})}
      {...(overflow ? { tabIndex: 0 } : {})}
      {...partAttributes(noticeBoxStyle, { tone: "quiet" })}
      {...slotAttributes(recordProseBlockStyle, {})}
    >
      {text}
    </div>
  );
}

/**
 * Draws a {@link RecordValue}.
 *
 * <p>`label` is the name of the field the value stands in; a prose or Markdown block
 * (`block: "prose"`, `block: "markdown"`) takes it as the name of its scrolling region. Every other
 * value draws without it.
 */
export function RecordValueView({ value, label }: { readonly value: RecordValue; readonly label?: string }): ReactNode {
  if (value === null || value === undefined || value === "") return <EmptyValue />;
  if (typeof value === "string" || typeof value === "number") return <>{value}</>;
  if ("figure" in value) {
    return <span {...slotAttributes(recordFigureStyle, { sign: value.sign ?? "none" })}>{value.figure}</span>;
  }
  if ("phone" in value) return value.phone === "" ? <EmptyValue /> : <PhoneCell value={value.phone} />;
  if ("meter" in value) return <RecordMeter meter={value.meter} />;
  if ("rich" in value) return value.rich === "" ? <EmptyValue /> : <PlateViewer value={value.rich} />;
  if ("image" in value) {
    const { image } = value;
    if ("src" in image) return <PictureThumbnail src={image.src} alt={image.alt} size={image.size} />;
    if (image.opens) return <AttachmentPicture address={image.address} title={image.opens} size={image.size} />;
    return <AttachmentThumbnail address={image.address} alt={image.alt} size={image.size} />;
  }
  if ("lines" in value) {
    if (value.lines.length === 0) return <EmptyValue />;
    return (
      <Flex direction="column" gap="xs" minSize {...partAttributes(recordLinesStyle, {})}>
        {value.lines.map((line, index) => (
          // The lines of a value keep their order, so the position names each.
          <Flex key={index} minSize>
            <RecordValueView value={line} />
          </Flex>
        ))}
      </Flex>
    );
  }
  if ("file" in value) return <AttachmentFile address={value.file.address} label={value.file.label} title={value.file.title} downloadName={value.file.downloadName} allowDownload={value.file.allowDownload} facts={value.file.facts} />;
  if ("place" in value) {
    return isPlace(value.place) ? <DetailFields.DetailLocationField latitude={value.place.latitude} longitude={value.place.longitude} /> : <EmptyValue />;
  }
  if ("excerpt" in value) return value.excerpt === "" ? <EmptyValue /> : <RecordExcerpt text={value.excerpt} />;
  if ("badges" in value) {
    return (
      // Badges wrap one by one inside the column; a badge's own words break only where the badge alone is longer than a record's field.
      <Flex gap="xs" wrap className="[&>*]:whitespace-nowrap" {...partAttributes(recordBadgesStyle, {})}>
        {shownBadges(value).map((badge, index) => (
          // Two badges may read the same (two files of one name), so the place in the row tells them apart.
          <RecordBadgeView key={`${index}:${badge.label}`} badge={badge} />
        ))}
        <FoldedBadges badges={value.badges.slice(shownBadges(value).length)} />
      </Flex>
    );
  }
  if ("gone" in value) {
    const { name, reason, badge, title, avatar, sub } = value.gone;
    // A record the reader may not open is its name and nothing more: the value is not hidden, and a
    // crossed-out eye beside it said that it was. The hover still says why it does not open.
    const deleted = reason === "deleted";
    const lines = (
      <Flex direction="column" gap="none" minSize>
        {/* The name wraps in a record's field, as a linked one does, and ellipsizes in a list's cell, which keeps one line; the icon of a deleted record keeps its width and is no focus stop. */}
        <Flex align="center" gap="xs" minSize>
          <Text as="span" {...(deleted ? { tone: "muted" as const } : {})} className={`${TEXT_FITS} cursor-default`}>
            {name}
          </Text>
          {deleted ? (
            <Text as="span" tone="muted" className="inline-flex shrink-0 cursor-default">
              <Trash2Icon className="size-3.5" role="img" aria-label={badge} data-record-gone-icon={reason} />
            </Text>
          ) : null}
        </Flex>
        {sub ? (
          <Text size="caption" tone="muted">
            {sub}
          </Text>
        ) : null}
      </Flex>
    );
    return (
      <Flex align="center" gap="sm" minSize title={title} data-record-gone={reason}>
        {avatar === undefined ? null : <InitialsAvatar name={name} seed={avatar} muted={deleted} />}
        {lines}
      </Flex>
    );
  }
  if ("link" in value) {
    if (value.check) return <CheckedReference value={value} />;
    // A person is the avatar, the name and the line naming what they are, as a gone person is.
    if (value.avatar !== undefined || value.sub !== undefined) {
      const { avatar, sub, ...name } = value;
      const lines = (
        // From the start edge: a stretched link is a bar as wide as the field, its words in the middle.
        <Flex direction="column" align="start" gap="none" minSize>
          <RecordValueView value={name} />
          {sub ? (
            <Text size="caption" tone="muted">
              {sub}
            </Text>
          ) : null}
        </Flex>
      );
      if (avatar === undefined) return lines;
      return (
        <Flex align="center" gap="sm" minSize>
          <InitialsAvatar name={value.link} seed={avatar} />
          {lines}
        </Flex>
      );
    }
    // A badge beside the name says something about that record (out of use), not about this one.
    if (value.badge) {
      const { badge, ...name } = value;
      return (
        <Flex align="center" gap="xs" minSize className={BADGE_WRAPS}>
          <RecordValueView value={name} />
          <span className="shrink-0">
            <RecordBadgeView badge={badge} />
          </span>
        </Flex>
      );
    }
    // The name as the link draws it: an identifier in the monospaced face, anything else as written.
    const name = value.code ? (
      <Text as="code" font="mono" className={TEXT_FITS}>
        {value.link}
      </Text>
    ) : (
      value.link
    );
    if (!value.onClick && !value.href) return <>{name}</>;
    if (value.onClick && value.href === undefined) return <PeekableReference text={value.link} name={name} opens={value.opens} onPeek={value.onClick} />;
    return <ReferenceLink name={name} label={linkLabel(value.link, value.opens)} onClick={value.onClick} href={value.href} />;
  }
  if ("text" in value && value.block === "prose") return <ProseBlock text={value.text} label={label} title={value.title} />;
  if ("text" in value && value.block === "markdown") return <MarkdownBlock text={value.text} label={label} />;
  if ("text" in value && value.block) return <MonoBlock className="w-full">{value.text}</MonoBlock>;
  if ("text" in value) {
    const lines = (
      <Flex direction="column" gap="none" minSize title={value.title}>
        <Flex align="center" gap="xs" className={BADGE_WRAPS}>
          {value.icon ? (
            <span aria-hidden {...(value.iconHue ? slotAttributes(recordIconTileStyle, { hue: value.iconHue }) : slotAttributes(recordValueIconStyle, {}))}>
              {value.icon}
            </span>
          ) : null}
          {value.code === "display" ? (
            <code {...slotAttributes(recordCodeDisplayStyle, {})}>{value.text}</code>
          ) : value.code ? (
            <Text as="code" font="mono" className={TEXT_FITS}>
              {value.text}
            </Text>
          ) : value.muted ? (
            <Text as="span" tone="muted" className={TEXT_FITS}>
              {value.text}
            </Text>
          ) : (
            <span className={TEXT_FITS}>{value.text}</span>
          )}
          {value.badge ? <RecordBadgeView badge={value.badge} /> : null}
        </Flex>
        {value.sub ? (
          <Text size="caption" tone="muted" className={TEXT_FITS}>
            {value.sub}
          </Text>
        ) : null}
      </Flex>
    );
    if (value.avatar === undefined) return lines;
    return (
      <Flex align="center" gap="sm" minSize>
        <InitialsAvatar name={value.text} seed={value.avatar} />
        {lines}
      </Flex>
    );
  }
  if (value.badge.mark) return <RecordMark badge={value.badge} mark={value.badge.mark} />;
  return (
    <span className="whitespace-nowrap" {...partAttributes(recordBadgesStyle, {})}>
      <RecordBadgeView badge={value.badge} />
    </span>
  );
}

/**
 * A badge in its tone, or, where it names a category hue, a neutral badge inside the hue's slot, which
 * draws it in the hue's colours: the hue wins over the tone.
 */
export function RecordBadgeView({ badge }: { readonly badge: RecordBadge }): ReactNode {
  if (!badge.hue) return <StatusBadge tone={badge.tone ?? "neutral"} label={badge.label} />;
  return (
    <span {...slotAttributes(recordBadgeHueStyle, { hue: badge.hue })}>
      <StatusBadge tone="neutral" label={badge.label} />
    </span>
  );
}

/** The badges a value draws as they are: all of them, or the first `limit` where more than that are held. */
function shownBadges(value: Extract<RecordValue, { badges: readonly RecordBadge[] }>): readonly RecordBadge[] {
  const limit = value.limit === undefined ? value.badges.length : Math.max(1, Math.floor(value.limit));
  return value.badges.length > limit ? value.badges.slice(0, limit) : value.badges;
}

/**
 * The badges a `limit` folded away, as one `+N` badge. Pointing at it or focusing it names them, one
 * a line; its accessible name is the same list, since the count alone says nothing of what is held.
 * It takes focus so a keyboard reaches the names, and it is no button: it does nothing when pressed,
 * and a press goes on to the row beneath it.
 */
function FoldedBadges({ badges }: { readonly badges: readonly RecordBadge[] }): ReactNode {
  if (badges.length === 0) return null;
  const names = badges.map((badge) => badge.label);
  return (
    // Its own provider, as a verb's icon button has: a value drawn outside the console's providers still names them.
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span tabIndex={0} role="note" aria-label={names.join(", ")} className="inline-flex cursor-default" data-slot="console-record-badges-more">
            <StatusBadge tone="neutral" label={`+${badges.length}`} />
          </span>
        </TooltipTrigger>
        <TooltipContent>
          <Flex direction="column" gap="xs">
            {names.map((name, index) => (
              <span key={`${index}:${name}`}>{name}</span>
            ))}
          </Flex>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

/** The name a link takes beside its text: the text first, since a reader who speaks to the page says what they see. */
function linkLabel(text: string, opens: string | undefined): string | undefined {
  if (opens === undefined || opens === "" || opens === text) return undefined;
  return opens.startsWith(text) ? opens : `${text}, ${opens}`;
}

/** A reference's name drawn as a link that opens its record; the press does not reach the row beneath it. */
function ReferenceLink({ name, label, onClick, href }: { readonly name: ReactNode; readonly label?: string; readonly onClick?: () => void; readonly href?: string }): ReactNode {
  const press = (event: MouseEvent) => {
    event.stopPropagation();
    if (onClick) {
      event.preventDefault();
      onClick();
    }
  };
  // An address on another origin (a public page of another app) opens beside the console, so the
  // record the reader came from stays where it was.
  const elsewhere = href !== undefined && isOtherOrigin(href);
  // A route of the app is written under the path the app is mounted at, which the router adapter knows.
  const router = useRouter();
  const address = href !== undefined && router?.buildHref && isAppRoute(href) ? router.buildHref(href) : href;
  return (
    <Button variant="link" size="link" asChild={href !== undefined} aria-label={label} onClick={press} className={LINK_WRAPS}>
      {address !== undefined ? (
        <a href={address} {...(elsewhere ? { target: "_blank", rel: "noreferrer" } : {})}>
          {name}
        </a>
      ) : (
        name
      )}
    </Button>
  );
}

/**
 * A reference that opens its record's peek, drawn as the product chose (`ConsoleProduct.references`):
 * the linked name, or the name in body text followed by the detail panel's peek trigger, named
 * 「<name> open」. The name is no control of its own then, so a press on it reaches the row. In a
 * record's field a finger opens it by the name too, which the button then covers (`recordReferenceStyle`).
 */
function PeekableReference({ text, name, opens, onPeek }: { readonly text: string; readonly name: ReactNode; readonly opens?: string; readonly onPeek: () => void }): ReactNode {
  const look = useConsoleReferences();
  const { t } = useTranslation(`${PACKAGE_NAMESPACE}/features`);
  if (look !== "open") return <ReferenceLink name={name} label={linkLabel(text, opens)} onClick={onPeek} />;
  return (
    <span {...slotAttributes(recordReferenceStyle, {})}>
      {typeof name === "string" ? <span className={TEXT_FITS}>{name}</span> : name}
      <PeekTriggerButton label={t("recordValue.openReference")} target={opens || text} onClick={onPeek} />
    </span>
  );
}

/** A badge drawn as a round check or cross in its tone, named by the badge's label. */
function RecordMark({ badge, mark }: { readonly badge: RecordBadge; readonly mark: "check" | "cross" }): ReactNode {
  const Glyph = mark === "check" ? CheckIcon : XIcon;
  return (
    <span role="img" aria-label={badge.label} title={badge.label} {...slotAttributes(recordMarkStyle, { tone: badge.tone ?? "neutral" })}>
      <Glyph aria-hidden strokeWidth={3} />
    </span>
  );
}

/** Whether an address is a route of the app (`/users?id=1`), which is served under the path the app is mounted at. */
export function isAppRoute(href: string): boolean {
  return href.startsWith("/") && !href.startsWith("//");
}

/** Whether an address leaves the page's own origin; a relative address never does. */
export function isOtherOrigin(href: string, here: string = typeof window === "undefined" ? "" : window.location.origin): boolean {
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(href)) return false;
  try {
    return new URL(href).origin !== here;
  } catch (error) {
    // A malformed address is read as the page's own; any other failure is not this function's to hide.
    if (error instanceof TypeError) return false;
    throw error;
  }
}
