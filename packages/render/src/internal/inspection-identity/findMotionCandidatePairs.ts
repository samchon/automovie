import type { IAutoMovieSceneCollision } from "@automovie/interface";

import type { ICollisionMotionPose } from "../collision-inspection/ICollisionMotionPose";
import type { IDynamicAabbNode } from "../collision-inspection/IDynamicAabbNode";
import type { IDynamicAabbTree } from "../collision-inspection/IDynamicAabbTree";
import { createDynamicAabbTree } from "../collision-inspection/createDynamicAabbTree";
import { insertDynamicAabbLeaf } from "../collision-inspection/insertDynamicAabbLeaf";
import { measureCollisionDisplacement } from "../collision-inspection/measureCollisionDisplacement";
import { queryDynamicAabbTree } from "../collision-inspection/queryDynamicAabbTree";
import type { ILayerState } from "./ILayerState";

/**
 * Find all external motion candidate pairs over `[first, last]` using a 3D
 * dynamic AABB tree (`btDbvt`, Bullet3 `d3afe76132fc`, zlib; active-body query
 * from JoltPhysics `BroadPhaseQuadTree`, `7f019b736a52`, MIT).
 *
 * Inserts all parts into a 3D swept-AABB tree and queries only moving parts
 * (`moved > 0`), completely avoiding static-vs-static comparisons and 1D X-axis
 * false positives while returning the exact same pair set as `candidates`.
 */
export function findMotionCandidatePairs(
  first: ILayerState,
  last: ILayerState,
): readonly (readonly [string, string])[] {
  const entries: ISweptEntry[] = [];
  const movingIndices: number[] = [];
  const tree: IDynamicAabbTree = createDynamicAabbTree();

  for (const [id, end] of last.motion) {
    const begin: ICollisionMotionPose | undefined = first.motion.get(id);
    if (begin === undefined) continue;
    const firstPart: IAutoMovieSceneCollision.IPart | undefined =
      first.parts.get(id);
    const lastPart: IAutoMovieSceneCollision.IPart | undefined =
      last.parts.get(id);
    const moved: number =
      firstPart !== undefined && firstPart === lastPart
        ? 0
        : measureCollisionDisplacement(begin, end);
    const grow: number = Math.min(moved * 0.5, 1e9);
    const minX: number = Math.min(begin.box.min.x, end.box.min.x) - grow;
    const minY: number = Math.min(begin.box.min.y, end.box.min.y) - grow;
    const minZ: number = Math.min(begin.box.min.z, end.box.min.z) - grow;
    const maxX: number = Math.max(begin.box.max.x, end.box.max.x) + grow;
    const maxY: number = Math.max(begin.box.max.y, end.box.max.y) + grow;
    const maxZ: number = Math.max(begin.box.max.z, end.box.max.z) + grow;
    const group: IAutoMovieSceneCollision.IGroup | undefined = lastPart?.group;
    const idx: number = entries.length;
    entries.push({
      id,
      minX,
      minY,
      minZ,
      maxX,
      maxY,
      maxZ,
      moved,
      thickness: end.thickness,
      group: group === undefined ? "" : `${group.kind}:${group.id}`,
    });
    if (moved > 0) movingIndices.push(idx);
    insertDynamicAabbLeaf(tree, minX, minY, minZ, maxX, maxY, maxZ, idx);
  }

  const pairs: (readonly [string, string])[] = [];
  const stack: IDynamicAabbNode[] = [];
  const exclusions: ReadonlyMap<string, ReadonlySet<string>> =
    last.collected.exclusions;

  for (let m: number = 0; m < movingIndices.length; ++m) {
    const i: number = movingIndices[m]!;
    const a: ISweptEntry = entries[i]!;
    const exclA: ReadonlySet<string> | undefined = exclusions.get(a.id);
    queryDynamicAabbTree(
      tree,
      a.minX,
      a.minY,
      a.minZ,
      a.maxX,
      a.maxY,
      a.maxZ,
      stack,
      (j: number): void => {
        if (j === i) return;
        const b: ISweptEntry = entries[j]!;
        // Deduplicate moving-vs-moving pairs by index; moving-vs-static is
        // visited once from the moving side.
        if (b.moved > 0 && j < i) return;
        if (a.group !== "" && a.group === b.group) return;
        if (exclA?.has(b.id) === true) return;
        if (a.moved + b.moved < Math.min(a.thickness, b.thickness) * 0.5)
          return;
        pairs.push(a.id < b.id ? [a.id, b.id] : [b.id, a.id]);
      },
    );
  }

  pairs.sort(
    (
      x: readonly [string, string],
      y: readonly [string, string],
    ): number =>
      (x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0) ||
      (x[1] < y[1] ? -1 : x[1] > y[1] ? 1 : 0),
  );
  return pairs;
}

interface ISweptEntry {
  readonly id: string;
  readonly minX: number;
  readonly minY: number;
  readonly minZ: number;
  readonly maxX: number;
  readonly maxY: number;
  readonly maxZ: number;
  readonly moved: number;
  readonly thickness: number;
  readonly group: string;
}
