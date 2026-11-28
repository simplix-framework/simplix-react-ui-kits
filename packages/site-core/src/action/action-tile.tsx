import type { ReactNode } from "react";
import { slotAttributes } from "@simplix-react/ui/design";

import { useRefusal, type SiteReason } from "./site-action";
import {
  siteActionTileBodyStyle,
  siteActionTileIconStyle,
  siteActionTileStyle,
  siteActionTilesStyle,
  siteActionTileTitleStyle,
  siteActionTileTrailStyle,
  siteActionTileWordsStyle,
} from "./action-tile.style";

/** Props for {@link SiteActionTile}. */
export interface SiteActionTileProps {
  /** A stable name among the tiles of one list. */
  readonly id: string;
  readonly title: ReactNode;
  /** What the choice is for, under the title. */
  readonly body?: ReactNode;
  /** A glyph before the words, which the product draws. */
  readonly icon?: ReactNode;
  /** The glyph at the end that says the tile leads on (a chevron), which the product draws. */
  readonly trail?: ReactNode;
  readonly onSelect: () => void;
  /** The choice was made on an earlier pass through the step: the tile says it is the one. */
  readonly pressed?: boolean;
  /** The tile cannot be pressed now; give `reason` with it. */
  readonly disabled?: boolean;
  /** Why it cannot be pressed now, drawn for a screen reader unless `describedBy` names a line. */
  readonly reason?: SiteReason;
  /** The id of the line on the page that says why the tile waits. */
  readonly describedBy?: string;
}

/**
 * A choice that goes on at once: a tile pressed as a whole, with its glyph, its title and what it
 * is for (a kind of visit, whether the host's number is known). A choice held until a later save
 * is a radio card instead.
 */
export function SiteActionTile({ id, title, body, icon, trail, onSelect, pressed, disabled = false, reason, describedBy }: SiteActionTileProps) {
  const refusal = useRefusal(disabled, reason, describedBy);
  return (
    <>
      <button
        {...slotAttributes(siteActionTileStyle, { pressed: pressed === true })}
        data-action={id}
        type="button"
        disabled={disabled}
        aria-pressed={pressed}
        aria-describedby={refusal.describedBy}
        onClick={onSelect}
      >
        {icon !== undefined ? (
          <span {...slotAttributes(siteActionTileIconStyle, {})} aria-hidden="true">
            {icon}
          </span>
        ) : null}
        <span {...slotAttributes(siteActionTileWordsStyle, {})}>
          <span {...slotAttributes(siteActionTileTitleStyle, {})}>{title}</span>
          {body !== undefined ? <span {...slotAttributes(siteActionTileBodyStyle, {})}>{body}</span> : null}
        </span>
        {trail !== undefined ? (
          <span {...slotAttributes(siteActionTileTrailStyle, {})} aria-hidden="true">
            {trail}
          </span>
        ) : null}
      </button>
      {refusal.hidden}
    </>
  );
}

/** Props for {@link SiteActionTiles}. */
export interface SiteActionTilesProps {
  readonly children: ReactNode;
}

/** Tiles one under the other. */
export function SiteActionTiles({ children }: SiteActionTilesProps) {
  return <div {...slotAttributes(siteActionTilesStyle, {})}>{children}</div>;
}
