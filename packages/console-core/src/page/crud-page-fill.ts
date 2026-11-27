/**
 * The classes that hand a list the height the window leaves, for a page whose spec asks for a
 * filled layout: the pane holding the list becomes a column that takes the rest of the page, so
 * what stands in the list's place (a board whose columns scroll within themselves) is as tall as
 * the window allows. A record that floats over the list (a dialog, a drawer) leaves the list its
 * full width, which is the case a filled list is drawn in; beside a panel, or as a page of its own,
 * the list keeps the page's scroll.
 *
 * @param layout the page spec's layout
 * @param shown how a record is presented
 * @returns the classes of the list-detail root and of its list pane, or nothing for a flowing list
 */
export function listFillClasses(layout: string | undefined, shown: string): { readonly root?: string; readonly list?: string } {
  if (layout !== "fill" || (shown !== "dialog" && shown !== "drawer")) return {};
  return { root: "flex min-h-0 flex-col", list: "min-h-0 flex-1" };
}
