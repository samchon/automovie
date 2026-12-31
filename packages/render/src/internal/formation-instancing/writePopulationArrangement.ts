import type { AutoMovieGeometryPopulationFormation } from "@automovie/geometry";
import type { IAutoMovieFormationMotionState } from "@automovie/interface";
import * as THREE from "three";

import type { IPopulationChunk } from "./IPopulationChunk";
import type { prepareFormationSpacingOffset } from "./prepareFormationSpacingOffset";
import type { preparePopulationMatrix } from "./preparePopulationMatrix";

/**
 * Write every member at its place under another spacing or layout. Both move a
 * member against its neighbours, so neither is a motion of the group.
 */
export function writePopulationArrangement(
  chunks: readonly IPopulationChunk[],
  arrangement: AutoMovieGeometryPopulationFormation.IFormationArrangementSample | null,
  { lateral, depth }: IAutoMovieFormationMotionState.ISpacingScale,
  offset: ReturnType<ReturnType<typeof prepareFormationSpacingOffset>>,
  matrix: ReturnType<typeof preparePopulationMatrix>,
  excepted?: ReadonlySet<number>,
  translateOnly: boolean = false,
): void {
  const bounds: THREE.Box3 = new THREE.Box3();
  const point: THREE.Vector3 = new THREE.Vector3();
  for (const chunk of chunks) {
    bounds.makeEmpty();
    for (const { members, mirrored, tiers } of chunk.batches) {
      // The levels share the matrices.
      const [mesh] = tiers.values();
      const array: THREE.TypedArray | undefined = mesh?.instanceMatrix.array;
      for (const [index, member] of members.entries()) {
        const { slot, place } = member;
        const standing: typeof member.standing = place.stand(arrangement);
        offset(standing.position, point);
        if (arrangement !== null) bounds.expandByPoint(point);
        if (excepted?.has(slot.slot)) {
          member.standing = standing;
          continue;
        }
        if (mesh === undefined) continue;
        if (translateOnly && array !== undefined) {
          const base: number = index * 16;
          array[base + 12] = mirrored ? -point.x : point.x;
          array[base + 13] = point.y;
          array[base + 14] = point.z;
        } else mesh.setMatrixAt(index, matrix(slot, standing.turn, point, mirrored));
      }
      if (mesh === undefined) continue;
      for (const tier of tiers.values()) {
        tier.boundingBox = null;
        tier.boundingSphere = null;
      }
      // One whole range replaces the sparse ones that wait for an upload.
      const { instanceMatrix } = mesh;
      instanceMatrix.clearUpdateRanges();
      instanceMatrix.addUpdateRange(0, instanceMatrix.array.length);
      instanceMatrix.needsUpdate = true;
    }
    if (bounds.isEmpty()) {
      offset(chunk.runtime.centroid, chunk.center);
      chunk.radius = chunk.restRadius * Math.max(1, lateral, depth);
    } else {
      bounds.getCenter(chunk.center);
      chunk.radius = bounds.max.distanceTo(chunk.center);
    }
  }
}
