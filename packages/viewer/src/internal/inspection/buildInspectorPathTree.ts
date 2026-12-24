import { AutoMovieRenderInspectionPath } from "@automovie/render";

import type { IAutoMovieViewerInspectorPathNode } from "../../inspector/IAutoMovieViewerInspectorPathNode";

/**
 * Build the outline tree of drawn object paths. Each `/`-separated prefix is one
 * node in first-seen order.
 *
 * @param paths Drawn object paths; a path repeats for each object that has it.
 * @returns Root nodes, each with the number of objects at its own path.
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
          pattern: AutoMovieRenderInspectionPath.select(prefix, true),
          drawn: false,
          objects: 0,
          children: [],
        };
        nodes.set(prefix, node);
        siblings.push(node);
      }
      siblings = node.children;
    }
    node!.drawn = true;
    node!.objects++;
  }
  return roots;
}
