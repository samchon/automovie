import type {
  IAutoMovieBeatCaption,
  IAutoMovieScript,
  IAutoMovieScriptNode,
} from "@automovie/interface";

import { screenplaySceneSlug } from "../screenplay-layout/screenplaySceneSlug";

/**
 * Index beat captions and their scene slugs by beat id.
 *
 * A script without a tree yields an empty map.
 */
export function buildBeatCaptions(
  script: IAutoMovieScript,
): Map<string, IAutoMovieBeatCaption> {
  const map: Map<string, IAutoMovieBeatCaption> = new Map();
  const tree: IAutoMovieScriptNode[] | null | undefined = script.tree;
  if (tree === undefined || tree === null) return map;

  const children: Map<string | null, IAutoMovieScriptNode[]> = new Map();
  for (const node of tree) {
    const list: IAutoMovieScriptNode[] = children.get(node.parent) ?? [];
    list.push(node);
    children.set(node.parent, list);
  }

  function walk(node: IAutoMovieScriptNode, slug: string | null): void {
    const current: string | null =
      node.kind === "scene" ? screenplaySceneSlug(node.payload) : slug;
    if (node.kind === "beat")
      map.set(node.payload.beat, {
        caption: node.payload.caption,
        slug: current,
      });
    for (const child of children.get(node.id) ?? []) walk(child, current);
  }
  for (const root of children.get(null) ?? []) walk(root, null);
  return map;
}
