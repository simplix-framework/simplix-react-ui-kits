import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon } from "lucide-react";
import { useTranslation } from "@simplix-react/i18n/react";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  useCrudListColumns,
  type CrudListSort,
} from "@simplix-react/ui";
import type { ReactNode } from "react";
import { partAttributes } from "@simplix-react/ui/design";

import { PACKAGE_NAMESPACE } from "./locales";
import { recordListSortStyle } from "./record-list.style";
import type { RecordColumn } from "./record-list-types";

/** A column the rows can be sorted by: the field the sort names and the header the reader knows it by. */
interface SortChoice {
  readonly field: string;
  readonly header: string;
}

/** The columns a header would sort by: those with a field, unless they say they do not sort. */
export function sortChoicesOf<Row>(columns: readonly RecordColumn<Row>[]): readonly SortChoice[] {
  return columns.flatMap((column) => (column.field !== undefined && column.sortable !== false ? [{ field: column.field, header: column.header }] : []));
}

/**
 * The sort of a list while its rows are drawn as cards, which have no header row to press: a button
 * naming the column and direction the rows are sorted by, and a menu of the sortable columns and
 * the two directions. It drives the list's own sort, the one the table's headers drive, so the
 * order holds across a switch of view; over the table it draws nothing, the headers being the sort
 * there. Reads the enclosing `CrudList`.
 */
export function RecordListSortMenu({ choices, sort }: { readonly choices: readonly SortChoice[]; readonly sort: CrudListSort }) {
  const { t } = useTranslation(PACKAGE_NAMESPACE + "/features");
  const columnCtx = useCrudListColumns();
  if (!columnCtx?.isCardMode || choices.length === 0) return null;
  const chosen = choices.find((choice) => choice.field === sort.field);
  const direction = sort.direction === "desc" ? t("recordList.sortDescending") : t("recordList.sortAscending");
  // A screen may sort by a field no column offers (a stamp, the stored order): the menu names no
  // column then, and the direction still turns that sort.
  const sorted = sort.field ?? undefined;
  const Arrow = !sorted ? ArrowUpDownIcon : sort.direction === "desc" ? ArrowDownIcon : ArrowUpIcon;
  const label = chosen ? t("recordList.sortLabel", { column: chosen.header, direction }) : sorted ? t("recordList.sortOrder", { direction }) : t("recordList.sort");
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          size="sm"
          variant="outline"
          aria-label={label}
          {...partAttributes(recordListSortStyle, {})}
        >
          {chosen ? t("recordList.sortBy", { column: chosen.header }) : t("recordList.sort")}
          <Arrow aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuLabel>{t("recordList.sortColumn")}</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={chosen?.field ?? ""} onValueChange={(field) => sort.setSort(field, sort.direction)}>
          {choices.map((choice) => (
            <DropdownMenuRadioItem key={choice.field} value={choice.field}>
              {choice.header}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuLabel>{t("recordList.sortDirection")}</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={sorted ? sort.direction : ""} onValueChange={(next) => sorted && sort.setSort(sorted, next === "desc" ? "desc" : "asc")}>
          <DropdownMenuRadioItem value="asc" disabled={!sorted}>
            {t("recordList.sortAscending")}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="desc" disabled={!sorted}>
            {t("recordList.sortDescending")}
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * Hands its child whether the list around it draws its rows as cards, which only the list's own
 * context knows: the toolbar reads it to leave the sort menu out over a table altogether.
 */
export function CardModeAware({ children }: { readonly children: (cardMode: boolean) => ReactNode }) {
  return <>{children(useCrudListColumns()?.isCardMode ?? false)}</>;
}
