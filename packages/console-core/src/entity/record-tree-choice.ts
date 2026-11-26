/** A choice of a hierarchy, with the choices under it. */
export interface RecordTreeChoice {
  readonly value: string;
  readonly label: string;
  readonly children?: readonly RecordTreeChoice[];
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
