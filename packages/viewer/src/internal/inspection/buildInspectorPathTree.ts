import type { IAutoMovieViewerInspectorPathNode } from "../../inspector/IAutoMovieViewerInspectorPathNode";

/**
 * Build the outline tree of drawn object paths. Each `/`-separated prefix is one
 * node in first-seen order; a root selects its subtree with `<root>/**`, and the
 * empty path has no pattern.
 *
 * @param paths Drawn object paths.
 * @returns Root nodes, each marked drawn when its own path was listed.
 */
export function buildInspectorPathTree(
  paths: readonly string[],
): IAutoMovieViewerInspectorPathNode[] {
  const roots: IAutoMovieViewerInspectorPathNode[] = [];
  const nodes: Map<string, IAutoMovieViewerInspectorPathNode> = new Map<
    string,
    IAutoMovieViewerInspectorPathNode
  >();
  for (const path of paths) {
    const names: string[] = path === "" ? [""] : path.split("/");
    let siblings: IAutoMovieViewerInspectorPathNode[] = roots;
    let node: IAutoMovieViewerInspectorPathNode | undefined;
    let prefix: string = "";
    for (let depth: number = 0; depth < names.length; depth++) {
      prefix = depth === 0 ? names[0]! : `${prefix}/${names[depth]!}`;
      node = nodes.get(prefix);
      if (node === undefined) {
        node = {
          name: names[depth]!,
          path: prefix,
          pattern: prefix === "" ? null : depth === 0 ? `${prefix}/**` : prefix,
          drawn: false,
          children: [],
        };
        nodes.set(prefix, node);
        siblings.push(node);
      }
      siblings = node.children;
    }
    node!.drawn = true;
  }
  return roots;
}
