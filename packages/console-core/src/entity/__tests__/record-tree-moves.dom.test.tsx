/** A row's reorder in a tree is offered where the row has a sibling, and closed with the reason where it has none. */
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("@simplix-react/i18n/react", async (original) => ({ ...(await original<object>()), useTranslation: () => ({ t: (key: string) => key, locale: "en", exists: () => true }) }));

import { useRecordTreeMoves } from "../record-tree-moves";

interface Unit {
  readonly id: string;
  readonly parentId: string | null;
  readonly name: string;
  readonly children: readonly Unit[];
}

const leaf = (id: string, parentId: string): Unit => ({ id, parentId, name: id, children: [] });
const root: Unit = { id: "company", parentId: null, name: "company", children: [leaf("it", "company"), leaf("hr", "company")] };

let mounted: Root | undefined;
let moves: ReturnType<typeof useRecordTreeMoves<Unit>> | undefined;

function Probe() {
  moves = useRecordTreeMoves<Unit>({ rows: [root], idField: "id", childrenField: "children", parentField: "parentId", orderField: "name", nameOf: (row) => row.name, onReorder: vi.fn(), labels: { reorder: "Reorder", move: "Move" } });
  return null;
}

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});
afterEach(() => {
  act(() => mounted?.unmount());
  mounted = undefined;
  moves = undefined;
});

describe("useRecordTreeMoves", () => {
  it("closes the reorder of a row that stands alone at its level", () => {
    mounted = createRoot(document.createElement("div"));
    act(() => mounted?.render(createElement(Probe)));
    const reorder = moves?.actions.find((one) => one.type === "reorder");
    expect(reorder?.disabled?.(root)).toBe("recordTree.reorderAlone");
    expect(reorder?.disabled?.(root.children[0]!)).toBeUndefined();
  });
});
