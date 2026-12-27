import { AutoMovieGeometryMeshQueryHierarchyOperations } from "@automovie/geometry";
import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";

import type { IGarmentPlace } from "./IGarmentPlace";
import type { boxGarmentSheet } from "./boxGarmentSheet";
import { measureGarmentFace } from "./measureGarmentFace";

const { boundMeshQueryPoint } = AutoMovieGeometryMeshQueryHierarchyOperations;

/**
 * Find the place of a surface nearest to a point.
 *
 * @param within Squared distance beyond which no place counts.
 * @param offsets Change in half thickness from the nominal surface, by retained face.
 * @param extra Upper bound of the offsets, for spatial exclusion.
 */
export function findGarmentPlace(
  root: IAutoMovieMeshQueryHierarchy<boxGarmentSheet.IEntry>,
  indices: ArrayLike<number>,
  positions: ArrayLike<number>,
  point: readonly [number, number, number],
  within: number = Infinity,
  offsets?: Float64Array,
  extra: number = Infinity,
): IGarmentPlace | null {
  const weights: Float64Array = new Float64Array(3);
  let shares: [number, number, number] = [0, 0, 0];
  let [found, least]: [number, number] = [-1, within];
  let gap: number = Infinity;
  visit(root, boundMeshQueryPoint(root, point));
  return found < 0 ? null : { face: found, shares, distance: least };

  function visit(
    node: IAutoMovieMeshQueryHierarchy<boxGarmentSheet.IEntry>,
    bound: number,
  ): void {
    const limit: number = offsets ? within : least;
    if (bound >= limit || (offsets && Math.sqrt(bound) - extra > gap)) return;
    if (node.type === "branch") {
      const left: number = boundMeshQueryPoint(node.left, point);
      const right: number = boundMeshQueryPoint(node.right, point);
      if (left <= right) {
        visit(node.left, left);
        visit(node.right, right);
      } else {
        visit(node.right, right);
        visit(node.left, left);
      }
      return;
    }
    for (const entry of node.triangles) {
      const cutoff: number = offsets ? within : least;
      const lower: number = boundMeshQueryPoint(entry, point, cutoff);
      if (
        lower >= cutoff ||
        (offsets &&
        Math.sqrt(lower) - offsets[entry.face]! > gap)
      )
        continue;
      const distance: number = measureGarmentFace(
        indices,
        positions,
        entry.face,
        ...point,
        weights,
      );
      if (offsets) {
        if (distance >= within) continue;
        const candidate: number = Math.sqrt(distance) - offsets[entry.face]!;
        if (candidate > gap || (candidate === gap &&
          entry.face >= found))
          continue;
        gap = candidate;
      } else if (distance >= least) continue;
      [least, found] = [distance, entry.face];
      shares = [weights[0]!, weights[1]!, weights[2]!];
    }
  }
}
