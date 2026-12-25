import { Flex } from "@simplix-react/ui";
import { slotAttributes } from "@simplix-react/ui/design";

import {
  recordComparisonGroupStyle,
  recordComparisonHeadStyle,
  recordComparisonNameStyle,
  recordComparisonRowStyle,
  recordComparisonStyle,
  recordComparisonTableStyle,
  recordComparisonValueStyle,
} from "./record-comparison.style";
import { RecordBadgeView, RecordValueView, type RecordBadge, type RecordValue } from "./record-value";

/** One of the records a {@link RecordComparison} sets beside the others. */
export interface RecordComparisonColumn {
  readonly key: string;
  /** What the record is to the decision ("the profile that stays"), not its name: two records compared often share theirs. */
  readonly title: string;
  /** A badge beside the title. */
  readonly badge?: RecordBadge;
}

/** One value the records are compared by. */
export interface RecordComparisonRow {
  readonly label: string;
  /** The value of each record, in the order of the columns. A value left out is drawn as the kit's empty mark. */
  readonly values: readonly RecordValue[];
}

/** Props for {@link RecordComparison}. */
export interface RecordComparisonProps {
  /** What is compared, said to a screen reader as the name of the table. */
  readonly label: string;
  readonly columns: readonly RecordComparisonColumn[];
  readonly rows: readonly RecordComparisonRow[];
}

/**
 * Records set beside each other, value by value, for a decision that is about which is which: two profiles about to
 * become one, a stored record and the one that takes its place.
 *
 * <p>A dialog and a record draw it as a section, by `comparison` of `RecordSection`. Two or three records are compared;
 * more are a list.
 *
 * <p>Where the box is narrow a row's name takes a line over its values, so the records stay beside each other. The roles
 * are written out because a browser takes them off a table drawn as a grid.
 */
export function RecordComparison({ label, columns, rows }: RecordComparisonProps) {
  return (
    <div {...slotAttributes(recordComparisonStyle, {})}>
      <table role="table" aria-label={label} {...slotAttributes(recordComparisonTableStyle, {})}>
        <thead role="rowgroup" {...slotAttributes(recordComparisonGroupStyle, {})}>
          <tr role="row" {...slotAttributes(recordComparisonRowStyle, { part: "head" })}>
            <td role="cell" {...slotAttributes(recordComparisonNameStyle, { corner: true })} />
            {columns.map((column) => (
              <th key={column.key} role="columnheader" scope="col" {...slotAttributes(recordComparisonHeadStyle, {})}>
                <Flex align="center" gap="xs" wrap>
                  {column.title}
                  {column.badge ? <RecordBadgeView badge={column.badge} /> : null}
                </Flex>
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup" {...slotAttributes(recordComparisonGroupStyle, {})}>
          {rows.map((row) => (
            <tr key={row.label} role="row" {...slotAttributes(recordComparisonRowStyle, { part: "body" })}>
              <th role="rowheader" scope="row" {...slotAttributes(recordComparisonNameStyle, { corner: false })}>
                {row.label}
              </th>
              {columns.map((column, index) => (
                <td key={column.key} role="cell" {...slotAttributes(recordComparisonValueStyle, {})}>
                  <RecordValueView value={row.values[index]} label={row.label} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
