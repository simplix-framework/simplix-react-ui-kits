import { useState } from "react";
import { Flex, Stack } from "@simplix-react/ui";
import { slotAttributes } from "@simplix-react/ui/design";
import { SegmentedControl } from "@simplix-react/ui/interaction";
import { useGroupedFigure } from "@simplix-react/i18n/react";

import { listTotal } from "./list-total";
import { RecordVerbs } from "./record-blocks";
import type { RecordTabContent, RecordTabList } from "./record-detail-types";
import { SubList } from "./record-detail-sublist";
import { recordTabListsChoiceStyle } from "./record-tab-lists.style";

/**
 * The rows one of a tab's lists holds: the count the screen gave, else the list's own total,
 * `undefined` while the list was not read. A screen that states `count: undefined` says that it does
 * not know the count, so the list's own total, 0 after a failed read, does not stand in for it.
 */
export function tabListCount(entry: RecordTabList): number | undefined {
  if ("count" in entry) return entry.count;
  const server = entry.list.list;
  return server ? listTotal(server) : entry.list.rows?.length;
}

/**
 * The figure a tab of several lists draws after its name: the sum of their counts once every one
 * is known, so the figure never reads low while one list is still answering.
 */
export function tabListsCount(lists: readonly RecordTabList[]): number | undefined {
  let sum = 0;
  for (const entry of lists) {
    const count = tabListCount(entry);
    if (count === undefined) return undefined;
    sum += count;
  }
  return sum;
}

/**
 * The list of a tab that stays chosen: the one the reader picked while it is still among the
 * lists, else the screen's first choice while it is, else the first. A list the reader may no
 * longer read leaves the tab, and the choice falls back rather than drawing nothing.
 */
export function chosenTabList(lists: readonly RecordTabList[], picked: string | undefined, preferred: string | undefined): RecordTabList | undefined {
  return lists.find((entry) => entry.key === picked) ?? lists.find((entry) => entry.key === preferred) ?? lists[0];
}

/**
 * The list a tab opens on where the screen names none: the first that holds rows, while every list before it is known to
 * hold none, so a tab that counts rows does not open on an empty list.
 */
export function openingTabList(lists: readonly RecordTabList[]): string | undefined {
  for (const entry of lists) {
    const count = tabListCount(entry);
    if (count === undefined) return undefined;
    if (count > 0) return entry.key;
  }
  return undefined;
}

/**
 * A tab's lists drawn one at a time: the control that names each with its count (two columns on a
 * phone), the chosen list's verbs beside it, and the chosen list under them. Each list is its own sub-list, so a list drawn
 * as the main table does not leave the next one chosen drawn as one too.
 *
 * @param content the tab's lists and the one chosen first
 * @param label what the control chooses among, for a screen reader: the tab's name
 */
export function TabLists({ content, label }: { readonly content: RecordTabContent; readonly label: string | undefined }) {
  const grouped = useGroupedFigure();
  const lists = content.lists ?? [];
  const [picked, setPicked] = useState<string | undefined>(undefined);
  // Judged as the tab opens: a list that empties or fills under the reader does not change places with another.
  const [opened] = useState(() => openingTabList(lists));
  const chosen = chosenTabList(lists, picked, content.defaultList ?? opened);
  if (!chosen) return null;
  const options = lists.map((entry) => {
    const count = tabListCount(entry);
    return { key: entry.key, label: count === undefined ? entry.label : `${entry.label} ${grouped(count)}` };
  });
  return (
    <Stack gap="sm">
      {lists.length > 1 || (chosen.verbs?.length ?? 0) > 0 ? (
        <Flex align="center" justify={lists.length > 1 ? "between" : "end"} gap="sm" wrap>
          {lists.length > 1 ? (
            <span className="flex items-center" {...slotAttributes(recordTabListsChoiceStyle, {})}>
              <SegmentedControl label={label ?? lists.map((entry) => entry.label).join(", ")} options={options} value={chosen.key} onChange={setPicked} />
            </span>
          ) : null}
          <RecordVerbs verbs={chosen.verbs} end />
        </Flex>
      ) : null}
      <SubList key={chosen.key} list={chosen.list} count={chosen.count} />
    </Stack>
  );
}
