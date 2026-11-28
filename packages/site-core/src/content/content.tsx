import type { ComponentProps, ReactNode } from "react";
import { MediaEmbed } from "@simplix-react/ui";
import { slotAttributes } from "@simplix-react/ui/design";
import { PlateViewer } from "@simplix-react/ui/plate-viewer";

import {
  siteContentBodyStyle,
  siteMediaFailedStyle,
  siteMediaProgressFillStyle,
  siteMediaProgressLabelStyle,
  siteMediaProgressStyle,
  siteMediaProgressTrackStyle,
  siteMediaStyle,
  siteScrollFrameStyle,
} from "./content.style";

/** Props for {@link SiteContentBody}. */
export interface SiteContentBodyProps {
  /** The body as it was saved: the editor's serialized value, plain text, or a parsed value. */
  readonly value: ComponentProps<typeof PlateViewer>["value"];
  /** The plugin set of the editor the body was written with, where it is not the default. */
  readonly variant?: ComponentProps<typeof PlateViewer>["variant"];
  /** What stands in the body's place while there is none. */
  readonly empty?: ReactNode;
}

/**
 * A formatted body a person wrote, read on a site page: the framework's viewer (its headings, lists,
 * links and tables) in the site's reading size. A value of plain text is one paragraph per line.
 */
export function SiteContentBody({ value, variant, empty }: SiteContentBodyProps) {
  const none = value === null || value === undefined || value === "";
  return <div {...slotAttributes(siteContentBodyStyle, {})}>{none ? empty : <PlateViewer value={value} variant={variant} />}</div>;
}

/** Props for {@link SiteScrollFrame}. */
export interface SiteScrollFrameProps {
  /** The frame's accessible name: it is a region the keyboard reaches, so it says what it holds. */
  readonly label: string;
  /** `sm` for a notice of a few paragraphs, `md` for a document. */
  readonly size?: "sm" | "md";
  readonly children: ReactNode;
}

/**
 * A frame a long body scrolls inside instead of stretching the page (the words of a pledge above
 * its signature). It is a named region with a tab stop, so a reader on the keyboard can scroll it.
 */
export function SiteScrollFrame({ label, size, children }: SiteScrollFrameProps) {
  return (
    <div {...slotAttributes(siteScrollFrameStyle, { size })} role="region" aria-label={label} tabIndex={0}>
      {children}
    </div>
  );
}

/** Props for {@link SiteMedia}. */
export interface SiteMediaProps {
  /** `video` plays a file the product serves; `frame` embeds another player or a document viewer. */
  readonly kind: "video" | "frame";
  readonly src: string;
  /** The accessible title of an embedded frame. */
  readonly title?: string;
  /** Called when a `video` has played to its end. */
  readonly onEnded?: () => void;
  /** Draws a `frame` at 16:9, as an embedded video player is. */
  readonly widescreen?: boolean;
  /** The height of a `frame` that is not widescreen, in CSS pixels (a document viewer). */
  readonly height?: number;
}

/** A video or an embedded page in a site frame: the framework's media part, which plays and reports. */
export function SiteMedia({ kind, src, title, onEnded, widescreen, height }: SiteMediaProps) {
  return (
    <div {...slotAttributes(siteMediaStyle, {})}>
      <MediaEmbed kind={kind} src={src} title={title} onEnded={onEnded} widescreen={widescreen} height={height} />
    </div>
  );
}

/** Props for {@link SiteMediaFailed}. */
export interface SiteMediaFailedProps {
  /** What the frame says to a screen reader ("The video cannot be played"). */
  readonly label: string;
  /** The glyph in the middle of the frame, which the product draws. */
  readonly mark: ReactNode;
}

/**
 * The place of a video that cannot be played: the player's frame with a mark in it. What happened
 * and the way on (a retry) are said by a notice under it.
 */
export function SiteMediaFailed({ label, mark }: SiteMediaFailedProps) {
  return (
    <div {...slotAttributes(siteMediaFailedStyle, {})} role="img" aria-label={label}>
      {mark}
    </div>
  );
}

/** The width of the seen share, held between none and all of the track. */
export function mediaProgressWidth(percent: number): string {
  return `${Math.min(100, Math.max(0, Number.isFinite(percent) ? percent : 0))}%`;
}

/** Props for {@link SiteMediaProgress}. */
export interface SiteMediaProgressProps {
  /** How far it was seen, from 0 to 100. */
  readonly percent: number;
  /** The words beside the bar, which also name it ("Progress 40%"). */
  readonly label: string;
}

/** How far a video or a course was seen: a progress bar and its words beside it. */
export function SiteMediaProgress({ percent, label }: SiteMediaProgressProps) {
  return (
    <div {...slotAttributes(siteMediaProgressStyle, {})}>
      <div {...slotAttributes(siteMediaProgressTrackStyle, {})} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label={label}>
        <i {...slotAttributes(siteMediaProgressFillStyle, {})} style={{ width: mediaProgressWidth(percent) }} />
      </div>
      <span {...slotAttributes(siteMediaProgressLabelStyle, {})}>{label}</span>
    </div>
  );
}
