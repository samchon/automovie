import type { ILooseCase } from "./ILooseCase";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import type { ILooseTrees } from "./ILooseTrees";
import { bindMatters } from "./bindMatters";
import { bindPierced } from "./bindPierced";
import { boundLooseLinks } from "./boundLooseLinks";
import { fitBoxTree } from "./fitBoxTree";
import { fitMatterTrees } from "./fitMatterTrees";
import { fitPiercedTree } from "./fitPiercedTree";
import { fitSunkenTree } from "./fitSunkenTree";

/**
 * Build the search trees that a span needs and that no span before it had, before anything asks them.
 *
 * What is already there stays as it is, because each search fits a tree to the places of its own second.
 *
 * @param trees Those of the request. They are written.
 * @param span What may meet in it.
 * @param state Where everything is at its begin.
 */
export function prepareTrees(
  one: ILooseCase,
  { solidTreeCache, pieceTree, searchCache, passedCache, sunkenCache }: ILooseTrees,
  { pairs, meets, weave, meshes }: Pick<ILooseSpan, "pairs" | "meets" | "weave" | "meshes">,
  { places, rigids }: Pick<ILooseState, "places" | "rigids">,
  second: number,
): void {
  if (
    solidTreeCache.tree === null &&
    one.links &&
    (pairs.length + meets.length > 0 || (meshes !== null && meshes.walls.size > 0))
  ) {
    const release = one.work?.reserve(6 * one.solids.length * Float64Array.BYTES_PER_ELEMENT);
    try {
      const boxes = boundLooseLinks(one, places, rigids, second, undefined, one.solids.length);
      fitBoxTree(solidTreeCache, boxes, one.storage);
    } finally {
      release?.();
    }
  }
  if (pieceTree.tree === null && weave.crosses.size > 0 && one.pieces.length > 2) {
    const { boxes } = pieceTree;
    for (let piece: number = 0; 6 * piece < boxes.length; ++piece)
      for (let axis: number = 0; axis < 3; ++axis) {
        const a: number = places[3 * one.pieces[2 * piece]! + axis]!;
        const b: number = places[3 * one.pieces[2 * piece + 1]! + axis]!;
        boxes[6 * piece + axis] = Math.min(a, b);
        boxes[6 * piece + axis + 3] = Math.max(a, b);
      }
    fitBoxTree(pieceTree, boxes, one.storage);
  }
  if (meshes === null) return;

  const { crosses, passes } = meshes;
  if (crosses.size > 0) {
    bindMatters(one, crosses, searchCache);
    const { asks, matterFacetIds, matterFacetTrees, matterEdgeIds, matterEdgeTrees } = searchCache;
    if (asks!.some((asked, matter) => asked && (
      (matterFacetIds[matter] && !matterFacetTrees[matter]) ||
      (matterEdgeIds[matter] && !matterEdgeTrees[matter])
    )))
      fitMatterTrees(one, searchCache, places, 0);
  }
  if (passes.size > 0) {
    bindPierced(one, passes, passedCache);
    if (passedCache.tree === null) fitPiercedTree(passedCache, places);
    for (const volume of one.meshes!.volumes)
      if (
        sunkenCache.trees.get(volume.matter)?.cells !== volume.volume.mesh.cells &&
        [...passes.values()].some(({ first, second: other }) =>
          first !== other && (first === volume.matter || other === volume.matter))
      )
        fitSunkenTree(volume, places, sunkenCache);
  }
}
