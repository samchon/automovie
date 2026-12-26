import type { IAutoMovieViewerInspectorPathNode } from "../../inspector/IAutoMovieViewerInspectorPathNode";

/**
 * Count the paths under each node of a tree that a filter keeps, in one pass.
 *
 * A node is kept when its own path or one beneath it contains the text. The count is
 * that of the whole tree under the node, whatever the filter keeps of it.
 *
 * @param tree The root nodes.
 * @param needle The text in lower case; the empty one keeps every node.
 */
export function markInspectorPaths(
  tree: readonly IAutoMovieViewerInspectorPathNode[],
  needle: string,
): ReadonlyMap<IAutoMovieViewerInspectorPathNode, number> {
  const kept: Map<IAutoMovieViewerInspectorPathNode, number> = new Map();
  /** The paths of some siblings and beneath them, and whether one of them is kept. */
  function mark(
    nodes: readonly IAutoMovieViewerInspectorPathNode[],
  ): readonly [count: number, found: boolean] {
    let count: number = 0;
    let found: boolean = false;
    for (const node of nodes) {
      const [under, below]: readonly [number, boolean] = mark(node.children);
      if (below || node.path.toLowerCase().includes(needle)) {
        kept.set(node, under);
        found = true;
      }
      count += 1 + under;
    }
    return [count, found];
  }
  mark(tree);
  return kept;
}
