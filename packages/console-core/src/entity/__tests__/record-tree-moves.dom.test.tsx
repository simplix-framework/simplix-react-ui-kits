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
const onMove = vi.fn();
// The runner's own process: this package declares no node types.
const node = (globalThis as unknown as { readonly process: Record<"on" | "off", (event: string, listener: () => void) => void> }).process;
let moves: ReturnType<typeof useRecordTreeMoves<Unit>> | undefined;

function Probe() {
  moves = useRecordTreeMoves<Unit>({ rows: [root], idField: "id", childrenField: "children", parentField: "parentId", orderField: "name", nameOf: (row) => row.name, onReorder: vi.fn(), onMove, labels: { reorder: "Reorder", move: "Move" } });
  return moves.dialogs;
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

  it("closes the dialog of a move the server refused and leaves the telling to the application", async () => {
    const unhandled = vi.fn();
    node.on("unhandledRejection", unhandled);
    onMove.mockRejectedValue(new Error("circular"));
    mounted = createRoot(document.body.appendChild(document.createElement("div")));
    act(() => mounted?.render(createElement(Probe)));
    act(() => moves?.actions.find((one) => one.type === "move")?.onClick?.(root.children[0]!));
    const dialog = () => document.querySelector("[role=dialog]");
    const button = (name: RegExp) => [...(dialog()?.querySelectorAll("button") ?? [])].find((one) => name.test(one.textContent ?? ""));
    await act(async () => button(/root/i)?.click());
    await act(async () => button(/^(tree\.move|move)$/i)?.click());
    await act(async () => new Promise((resolve) => setTimeout(resolve, 20)));
    node.off("unhandledRejection", unhandled);
    expect(onMove).toHaveBeenCalledExactlyOnceWith("it", null);
    expect(dialog()).toBeNull();
    expect(unhandled).not.toHaveBeenCalled();
  });
});
