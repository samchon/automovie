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
): void {
  const bounds: THREE.Box3 = new THREE.Box3();
  const point: THREE.Vector3 = new THREE.Vector3();
  for (const chunk of chunks) {
    bounds.makeEmpty();
    for (const { members, mirrored, tiers } of chunk.batches) {
      // The levels share the matrices.
      const [mesh] = tiers.values();
      for (const [index, { slot, positionAt }] of members.entries()) {
        const designed: ReturnType<typeof positionAt> = positionAt(arrangement);
        offset(designed, point);
        if (arrangement !== null) bounds.expandByPoint(point);
        mesh?.setMatrixAt(index, matrix(slot, designed, point, mirrored));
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
