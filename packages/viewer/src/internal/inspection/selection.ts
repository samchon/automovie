import type { IAutoMovieViewerInspectorAction } from "../../inspector/IAutoMovieViewerInspectorAction";
import type { IAutoMovieViewerInspectorPathNode } from "../../inspector/IAutoMovieViewerInspectorPathNode";
import { locateInspectorFinding } from "./locateInspectorFinding";
import type { AutoMovieViewerInspector } from "../../inspector/AutoMovieViewerInspector";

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

export function showInspectorFinding(
  props: AutoMovieViewerInspector.IShowFindingRequest,
): void {
  const { observation, paths, playhead, dispatch }: AutoMovieViewerInspector.IShowFindingRequest = props;
  const action: IAutoMovieViewerInspectorAction.ILocate =
    locateInspectorFinding({ observation, paths });
  playhead.seek(action.seconds);
  playhead.pause();
  dispatch({
    ...action,
    seconds: playhead.getSnapshot().seconds,
  });
}
