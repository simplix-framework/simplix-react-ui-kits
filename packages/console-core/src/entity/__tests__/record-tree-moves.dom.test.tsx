/** A row's reorder in a tree is offered where the row has a sibling, and closed with the reason where it has none. */
import { act, createElement } from "react";
import { MutationCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("@simplix-react/i18n/react", async (original) => ({ ...(await original<object>()), useTranslation: () => ({ t: (key: string) => key, locale: "en", exists: () => true }) }));

// The page's word for the row that was moved.
const showRow = vi.hoisted(() => vi.fn());
vi.mock("../../shell/scroll-places", () => ({ useShowSavedRow: () => showRow }));

// The order is changed by dragging, which jsdom has no layout for: the dialog is one press that turns the order round, and
// closes itself with it as the real one does.
interface Reorder {
  readonly siblings: Unit[];
  readonly parentId: string | null;
  readonly config: { readonly onReorder: (parentId: string | null, items: Unit[]) => unknown };
  readonly onOpenChange: (open: boolean) => void;
}
let reorder: Reorder | undefined;
vi.mock("@simplix-react/ui", async (original) => ({
  ...(await original<object>()),
  TreeReorderDialog: (props: Reorder) => {
    reorder = props;
    const turned = () => {
      props.config.onReorder(props.parentId, [...props.siblings].reverse());
      props.onOpenChange(false);
    };
    return createElement("div", { role: "dialog" }, createElement("button", { onClick: turned }, "reorder"));
  },
}));

import { useRecordTreeMoves } from "../record-tree-moves";

interface Unit {
  readonly id: string;
  readonly parentId: string | null;
  readonly name: string;
  readonly order?: number;
  readonly children: readonly Unit[];
}

const leaf = (id: string, parentId: string): Unit => ({ id, parentId, name: id, children: [] });
const root: Unit = { id: "company", parentId: null, name: "company", children: [leaf("it", "company"), leaf("hr", "company")] };

/** The tree as it was last read. */
let read = [root];
let mounted: Root | undefined;
const onMove = vi.fn();
const onReorder = vi.fn();
const onFailed = vi.fn();
/** What the application hears of a failed mutation. */
const heard = vi.fn();
const client = new QueryClient({ mutationCache: new MutationCache({ onError: (error, _variables, _result, mutation) => void heard((error as Error).message, mutation.meta) }) });
// The runner's own process: this package declares no node types.
const node = (globalThis as unknown as { readonly process: Record<"on" | "off", (event: string, listener: () => void) => void> }).process;
let moves: ReturnType<typeof useRecordTreeMoves<Unit>> | undefined;

function Probe() {
  moves = useRecordTreeMoves<Unit>({ rows: read, idField: "id", childrenField: "children", parentField: "parentId", orderField: "order", nameOf: (row) => row.name, onReorder, onMove, onFailed, labels: { reorder: "Reorder", move: "Move" } });
  return moves.dialogs;
}

const drawn = () => createElement(QueryClientProvider, { client }, createElement(Probe));

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});
afterEach(() => {
  act(() => mounted?.unmount());
  mounted = undefined;
  moves = undefined;
  read = [root];
});

describe("useRecordTreeMoves", () => {
  it("closes the reorder of a row that stands alone at its level", () => {
    mounted = createRoot(document.createElement("div"));
    act(() => mounted?.render(drawn()));
    const reorder = moves?.actions.find((one) => one.type === "reorder");
    expect(reorder?.disabled?.(root)).toBe("recordTree.reorderAlone");
    expect(reorder?.disabled?.(root.children[0]!)).toBeUndefined();
  });

  it("closes the dialog of a move that failed, tells the application as of a write no form stands behind, and reads the tree again", async () => {
    const unhandled = vi.fn();
    node.on("unhandledRejection", unhandled);
    onMove.mockRejectedValue(new Error("circular"));
    mounted = createRoot(document.body.appendChild(document.createElement("div")));
    act(() => mounted?.render(drawn()));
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
    // A read the move needs first fails outside every mutation of the page: this is the only one that tells it.
    expect(heard).toHaveBeenCalledExactlyOnceWith("circular", { noForm: true });
    expect(onFailed).toHaveBeenCalledOnce();
  });

  it("has the row in sight under its new parent, named before the tree can be read again", async () => {
    showRow.mockClear();
    onMove.mockImplementation(async () => void expect(showRow).toHaveBeenCalledExactlyOnceWith("it"));
    mounted = createRoot(document.body.appendChild(document.createElement("div")));
    act(() => mounted?.render(drawn()));
    act(() => moves?.actions.find((one) => one.type === "move")?.onClick?.(root.children[0]!));
    const button = (name: RegExp) => [...document.querySelectorAll<HTMLElement>("[role=dialog] button")].find((one) => name.test(one.textContent ?? ""));
    await act(async () => button(/root/i)?.click());
    await act(async () => button(/^(tree\.move|move)$/i)?.click());
    await act(async () => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(document.querySelector("[role=dialog]")).toBeNull();
    expect(showRow).toHaveBeenCalledExactlyOnceWith("it");
  });

  it.each(["move", "reorder"] as const)("leaves the dialog the reader opened before the first %s was answered", async (kind) => {
    const answers: (() => void)[] = [];
    const slow = () => new Promise<void>((resolve) => void answers.push(resolve));
    onMove.mockImplementation(slow);
    onReorder.mockImplementation(slow);
    mounted = createRoot(document.body.appendChild(document.createElement("div")));
    act(() => mounted?.render(drawn()));
    const open = (row: Unit) => act(() => moves?.actions.find((one) => one.type === kind)?.onClick?.(row));
    const dialog = () => document.querySelector("[role=dialog]");
    const press = (name: RegExp) => act(async () => [...(dialog()?.querySelectorAll("button") ?? [])].find((one) => name.test(one.textContent ?? ""))?.click());
    open(root.children[0]!);
    if (kind === "move") await press(/root/i);
    await press(kind === "move" ? /^(tree\.move|move)$/i : /reorder/);
    expect(answers).toHaveLength(1);
    expect(dialog()).toBeNull();
    open(root.children[1]!);
    expect(dialog()).not.toBeNull();
    const given = reorder?.siblings;
    await act(async () => answers[0]!());
    await act(async () => new Promise((resolve) => setTimeout(resolve, 20)));
    // The write was followed by a read, whose rows are none of the objects drawn before.
    read = structuredClone(read);
    act(() => mounted?.render(drawn()));
    expect(dialog()).not.toBeNull();
    // Another list would have the real dialog drop the order the reader has under way.
    expect(reorder?.siblings).toBe(given);
  });
});
