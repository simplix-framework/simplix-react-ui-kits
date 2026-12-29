import type { ReactNode } from "react";

/** A choice of a hierarchy, with the choices under it. */
export interface RecordTreeChoice {
  readonly value: string;
  readonly label: string;
  /** Drawn before the label, in the tree and in the chosen value: a folder for an organization, a person for staff. */
  readonly icon?: ReactNode;
  /** The node is a folder even with nothing under it, so a cascade never stores it. Left out, "has children". */
  readonly branch?: boolean;
  /** `false`: the node only opens on its name and is never chosen (an organization over its staff). */
  readonly selectable?: boolean;
  /** A node that cannot be chosen now, drawn shut; a string says why, in small text beside the label. */
  readonly disabled?: boolean | string;
  /**
   * What the node is called once it is chosen, where its label in the tree leans on the rows above
   * it: a floor reads 「3F」 under its building and 「Main · 3F」 as a chosen value. Left out, the label.
   */
  readonly chosenLabel?: string;
  readonly children?: readonly RecordTreeChoice[];
}

/** The node of a hierarchy a value names, or nothing where it holds none. */
export function treeNodeOf(nodes: readonly RecordTreeChoice[], value: string): RecordTreeChoice | undefined {
  for (const node of nodes) {
    const found = node.value === value ? node : treeNodeOf(node.children ?? [], value);
    if (found) return found;
  }
  return undefined;
}

/**
 * The labels of the chosen nodes of a hierarchy, in the order they were chosen. A value the tree
 * does not hold is told as it is stored, so a choice made before the tree was read stays visible.
 *
 * @param nodes the hierarchy
 * @param values the chosen values
 */
export function treeLabels(nodes: readonly RecordTreeChoice[], values: readonly string[]): string[] {
  const labels = new Map<string, string>();
  const collect = (level: readonly RecordTreeChoice[]) => {
    for (const node of level) {
      labels.set(node.value, node.label);
      if (node.children) collect(node.children);
    }
  };
  collect(nodes);
  return values.map((value) => labels.get(value) ?? value);
}
