import type { MouseEvent, ReactNode } from "react";
import { slotAttributes } from "@simplix-react/ui/design";

import { type SiteActionState, useRefusal } from "../action/site-action";
import { SiteLink } from "../link/site-link";
import { siteBadgeStyle, siteCaptionStyle, siteChipDotStyle, siteChipStyle, siteLiveStyle, siteSkeletonGroupStyle, siteSkeletonStyle, siteSpinnerStyle, siteTextActionStyle } from "./site-page.style";

/** How a {@link SiteChip} reads: plain, the accent, or a state that went well, needs care or failed. */
export type SiteChipTone = "neutral" | "accent" | "good" | "warn" | "bad" | "voice";

/** Props for {@link SiteChip}. */
export interface SiteChipProps {
  readonly tone?: SiteChipTone;
  /** A still dot in the tone's colour before the words. */
  readonly dot?: boolean;
  readonly children: ReactNode;
}

/** A status in one to three words. The words carry the state; the colour only repeats it. */
export function SiteChip({ tone, dot = false, children }: SiteChipProps) {
  return (
    <span {...slotAttributes(siteChipStyle, { tone })}>
      {dot ? <span {...slotAttributes(siteChipDotStyle, {})} aria-hidden="true" /> : null}
      {children}
    </span>
  );
}

/** Props for {@link SiteSpinner}. */
export interface SiteSpinnerProps {
  /** `sm` beside a line of words, `lg` inside a page's round mark. */
  readonly size?: "sm" | "lg";
}

/** A ring that turns while something runs; it says nothing itself, the words beside it do. */
export function SiteSpinner({ size }: SiteSpinnerProps = {}) {
  return <span {...slotAttributes(siteSpinnerStyle, { size })} aria-hidden="true" />;
}

/** Props for {@link SiteSkeleton}. */
export interface SiteSkeletonProps {
  /** `line` a line of text (the default), `title` a heading, `block` a card or a picture, `round` a mark. */
  readonly shape?: "line" | "title" | "block" | "round";
  /** How much of the row a line, a title or a block takes; the whole row when absent. A round mark keeps its size. */
  readonly width?: "full" | "wide" | "half" | "narrow";
}

/**
 * The place of something still being read, in the shape of what will stand there. It says nothing
 * itself: put the shapes of one part in a {@link SiteSkeletonGroup}, which names the wait once.
 */
export function SiteSkeleton({ shape, width }: SiteSkeletonProps = {}) {
  return <span {...slotAttributes(siteSkeletonStyle, { shape, width: shape === "round" ? undefined : width })} aria-hidden="true" />;
}

/** Props for {@link SiteSkeletonGroup}. */
export interface SiteSkeletonGroupProps {
  /** The words a screen reader reads for the wait, such as "Loading your visits". */
  readonly label: ReactNode;
  /** The {@link SiteSkeleton} shapes, or rows and cards of the product that hold them. */
  readonly children: ReactNode;
}

/**
 * The shapes of one waiting part: a column that a screen reader reads as one busy status with its
 * label, while the shapes themselves stay hidden from it.
 */
export function SiteSkeletonGroup({ label, children }: SiteSkeletonGroupProps) {
  return (
    <div {...slotAttributes(siteSkeletonGroupStyle, {})} role="status" aria-busy="true">
      <span {...slotAttributes(siteLiveStyle, {})}>{label}</span>
      {children}
    </div>
  );
}

/** Props for {@link SiteCaption}. */
export interface SiteCaptionProps {
  readonly children: ReactNode;
}

/** A small muted line under a part. */
export function SiteCaption({ children }: SiteCaptionProps) {
  return <p {...slotAttributes(siteCaptionStyle, {})}>{children}</p>;
}

/** Props for {@link SiteLive}. */
export interface SiteLiveProps {
  /** What a screen reader says; a change of it is spoken. Empty says nothing. */
  readonly children?: ReactNode;
}

/** A status line only a screen reader reads; it stays mounted so each change of its words is spoken. */
export function SiteLive({ children }: SiteLiveProps) {
  return (
    <span {...slotAttributes(siteLiveStyle, {})} role="status">
      {children}
    </span>
  );
}

/** Props for {@link SiteBadge}. */
export interface SiteBadgeProps {
  readonly tone?: "neutral" | "warn";
  /** A glyph before the words, which the product draws. */
  readonly icon?: ReactNode;
  /** What the badge means in full, shown on hover. */
  readonly title?: string;
  readonly children: ReactNode;
}

/** A small badge in a tone with its glyph, such as a draft mark beside a document's title. */
export function SiteBadge({ tone, icon, title, children }: SiteBadgeProps) {
  return (
    <span {...slotAttributes(siteBadgeStyle, { tone })} title={title}>
      {icon}
      {children}
    </span>
  );
}

/** Props for {@link SiteTextAction}. */
export type SiteTextActionProps = SiteActionState & {
  readonly children: ReactNode;
  /** The address it opens; drawn as a link. Without it, or when disabled, it is a button. */
  readonly href?: string;
  readonly onSelect?: (event: MouseEvent<HTMLElement>) => void;
  /** The accessible name, where the words alone repeat elsewhere on the page. */
  readonly name?: string;
  readonly kind?: "link" | "inline" | "muted";
  /** The id of a line on the page that says more, such as why the action cannot run now. */
  readonly describedBy?: string;
};

/** An action written as a link inside text: a link when it opens an address, a button otherwise. */
export function SiteTextAction({ children, href, onSelect, disabled = false, reason, name, kind, describedBy }: SiteTextActionProps) {
  const marks = slotAttributes(siteTextActionStyle, { kind });
  const refusal = useRefusal(disabled, reason, describedBy);
  if (href !== undefined && !disabled) {
    return (
      <SiteLink {...marks} href={href} onClick={onSelect} aria-label={name} aria-describedby={describedBy}>
        {children}
      </SiteLink>
    );
  }
  return (
    <>
      <button {...marks} type="button" disabled={disabled} aria-label={name} aria-describedby={refusal.describedBy} onClick={onSelect}>
        {children}
      </button>
      {refusal.hidden}
    </>
  );
}
