import type { ReactNode } from "react";
import { useTranslation } from "@simplix-react/i18n/react";
import { Flex, Stack, Text } from "@simplix-react/ui";
import { PACKAGE_NAMESPACE } from "./locales";
import {
  targetBarsStyle,
  targetDeltaStyle,
  targetFiguresStyle,
  targetFillStyle,
  targetLabelStyle,
  targetLegendStyle,
  targetMarkStyle,
  targetRowStyle,
  targetSwatchStyle,
  targetTrackStyle,
} from "./target-bar.style";
import { slotAttributes } from "@simplix-react/ui/design";

/** One measure and the target it is being read against. */
export interface TargetBarRow {
  /** Stable key, unique within the chart. */
  readonly key: string;
  /** What is being measured — 위험성평가 이행률 · 교육 이수율. */
  readonly label: string;
  /** Where it stands now. */
  readonly value: number;
  /** What it is aiming at. Drawn as a rule across the track, not as a second bar. */
  readonly target: number;
  /** What both numbers are counted in — `%` · 건 · 명. */
  readonly unit?: string;
  /** The look of the row and its fill: `changed` for a value being replaced, `error` for one refused. */
  readonly tone?: "changed" | "error";
  /**
   * The figures text. A string replaces the `value / target` text; an object writes the old figure
   * struck through, an arrow, the new figure and, where given, the move with its direction. A
   * `direction` without a `delta` draws the mark alone: a move whose size cannot be stated (two
   * lengths in different units) still says which way it goes.
   */
  readonly valueText?:
    | string
    | {
        readonly from: string;
        readonly to: string;
        readonly delta?: string;
        readonly direction?: "up" | "down";
      };
}

/** Props for {@link TargetBar}. */
export interface TargetBarProps {
  readonly rows: readonly TargetBarRow[];
  /**
   * The top of the scale every row is drawn against.
   *
   * <p>One scale for the whole chart, so two rows of the same length mean the same thing. Defaults
   * to the largest value or target present, which is right for a set counted in one unit and wrong
   * for a set that is not — 「축은 하나다」 is the board's rule and this is where it is kept.
   */
  readonly max?: number;
  /**
   * How a bar is read. `progress` (the default) fills towards the target; `comparison` reads the
   * fill as a new value and the rule as the value it replaces, so the fill is always drawn in the
   * primary look.
   */
  readonly reading?: "progress" | "comparison";
  /** `stacked` (the default) puts the track under the label; `inline` puts label, track and figures on one line. */
  readonly layout?: "stacked" | "inline";
  /** A key drawn once above the rows: the words for the fill, the rule and, if any row is changed, the tone. */
  readonly legend?: {
    readonly value: string;
    readonly target: string;
    readonly changed?: string;
  };
}

/**
 * 목표까지의 진척 (P-25) — a bar with the target drawn across it.
 *
 * <p><b>The one shape of the board's five the framework cannot express.</b> 선 · 막대 · 누적 ·
 * 분포 are `LineChart`, `BarChart`, a stacked `BarChart` and a `BarChart` over bins; none of the
 * framework's chart props carries an annotation, so a target has nowhere to go and the reader is
 * left comparing a bar against a number written somewhere else.
 *
 * <p><b>The target is a rule, not a second bar.</b> Two bars invite the reader to compare their
 * lengths and answer 「어느 쪽이 큰가」; a rule answers the question that was asked — 「목표에
 * 닿았는가」 — with one glance and no arithmetic.
 *
 * <p><b>The numbers are beside the shape, so nothing is read off pixels.</b> That is also the
 * board's 「같은 데이터를 표로도 제공한다」 rule met at the size this shape has: a reader using a
 * screen reader gets the two figures rather than a picture with no values in it.
 */
export function TargetBar({ rows, max, reading, layout, legend }: TargetBarProps) {
  const { t } = useTranslation(`${PACKAGE_NAMESPACE}/features`);
  const ceiling =
    max ?? rows.reduce((high, row) => Math.max(high, row.value, row.target), 0) ?? 0;
  // Without any of the new options the bar draws today's markup, a string `valueText` aside.
  const compared =
    reading !== undefined ||
    layout !== undefined ||
    legend !== undefined ||
    rows.some((row) => row.tone !== undefined || typeof row.valueText === "object");

  if (compared) {
    const rowLayout = layout ?? "stacked";
    const comparison = reading === "comparison";
    return (
      <div {...slotAttributes(targetBarsStyle, { layout: rowLayout })}>
        {legend ? (
          <ul {...slotAttributes(targetLegendStyle, {})}>
            <li>
              <span aria-hidden {...slotAttributes(targetSwatchStyle, { kind: "value" })} />
              {legend.value}
            </li>
            <li>
              <span aria-hidden {...slotAttributes(targetSwatchStyle, { kind: "target" })} />
              {legend.target}
            </li>
            {legend.changed ? (
              <li>
                <span aria-hidden {...slotAttributes(targetSwatchStyle, { kind: "changed" })} />
                {legend.changed}
              </li>
            ) : null}
          </ul>
        ) : null}
        {rows.map((row) => {
          const share = ceiling > 0 ? Math.min(100, (row.value / ceiling) * 100) : 0;
          const mark = ceiling > 0 ? Math.min(100, (row.target / ceiling) * 100) : 0;
          const unit = row.unit ?? "";
          const text = row.valueText;
          const plain = `${row.value}${unit} / ${row.target}${unit}`;
          let figures: ReactNode;
          if (typeof text === "object") {
            figures = (
              <>
                <del>{text.from}</del>
                <span aria-hidden>→</span>
                <b>{text.to}</b>
                {text.delta !== undefined || text.direction ? (
                  <span {...slotAttributes(targetDeltaStyle, {})}>
                    {text.direction ? <span aria-hidden>{text.direction === "up" ? "▲" : "▼"}</span> : null}
                    {text.delta !== undefined ? ` ${text.delta}` : null}
                  </span>
                ) : null}
              </>
            );
          } else {
            figures = text ?? plain;
          }
          let name = `${row.label} ${plain}`;
          if (comparison) {
            const named = t("targetBar.comparison", {
              label: row.label,
              target: typeof text === "object" ? text.from : `${row.target}${unit}`,
              value: typeof text === "object" ? text.to : (text ?? `${row.value}${unit}`),
            });
            if (typeof text === "object" && text.direction && text.delta !== undefined) {
              name = t(text.direction === "up" ? "targetBar.up" : "targetBar.down", {
                comparison: named,
                delta: text.delta,
              });
            } else if (typeof text === "object" && text.direction) {
              // The mark is hidden from assistive technology, so the name says the direction it draws.
              name = t(text.direction === "up" ? "targetBar.upOnly" : "targetBar.downOnly", { comparison: named });
            } else {
              name = named;
            }
          }
          return (
            <div key={row.key} {...slotAttributes(targetRowStyle, { layout: rowLayout, tone: row.tone })}>
              <span {...slotAttributes(targetLabelStyle, {})}>{row.label}</span>
              <div role="img" aria-label={name} {...slotAttributes(targetTrackStyle, { framed: true })}>
                <div
                  className="h-full"
                  style={{ width: `${share}%` }}
                  {...slotAttributes(targetFillStyle, {
                    reached: comparison ? true : row.value >= row.target,
                    tone: row.tone,
                  })}
                />
                <div
                  className="absolute inset-y-0 w-px"
                  style={{ left: `${mark}%` }}
                  aria-hidden
                  {...slotAttributes(targetMarkStyle, {})}
                />
              </div>
              <span {...slotAttributes(targetFiguresStyle, {})}>{figures}</span>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <Stack gap="sm">
      {rows.map((row) => {
        // Guarded rather than trusted: a ceiling of zero is what an empty period answers with, and
        // dividing by it paints every track full — the reading furthest from the truth.
        const share = ceiling > 0 ? Math.min(100, (row.value / ceiling) * 100) : 0;
        const mark = ceiling > 0 ? Math.min(100, (row.target / ceiling) * 100) : 0;
        const reached = row.value >= row.target;
        const unit = row.unit ?? "";
        return (
          <Stack key={row.key} gap="xs">
            <Flex align="baseline" justify="between" gap="sm">
              <Text size="sm" className="min-w-0 truncate">
                {row.label}
              </Text>
              <Text size="caption" tone="muted" className="shrink-0">
                {typeof row.valueText === "string" ? row.valueText : `${row.value}${unit} / ${row.target}${unit}`}
              </Text>
            </Flex>
            {/* A track and a rule are a drawing rather than a layout, and the framework has no
                primitive for either — `Flex` and `Stack` arrange things, they do not paint one.
                The figures above carry the same two numbers, so nothing here is read off pixels. */}
            <div
              className="relative h-2 w-full overflow-hidden"
              role="img"
              aria-label={`${row.label} ${row.value}${unit} / ${row.target}${unit}`}
              {...slotAttributes(targetTrackStyle, {})}
            >
              <div
                className="h-full"
                style={{ width: `${share}%` }}
                {...slotAttributes(targetFillStyle, { reached })}
              />
              <div
                className="absolute inset-y-0 w-px"
                style={{ left: `${mark}%` }}
                aria-hidden
                {...slotAttributes(targetMarkStyle, {})}
              />
            </div>
          </Stack>
        );
      })}
    </Stack>
  );
}
