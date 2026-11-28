import type { ComponentProps, ReactNode } from "react";
import { MediaEmbed } from "@simplix-react/ui";
import { slotAttributes } from "@simplix-react/ui/design";
import { PlateViewer } from "@simplix-react/ui/plate-viewer";

import { siteContentBodyStyle, siteMediaStyle, siteScrollFrameStyle } from "./content.style";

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
