import type { AutoMovieGeometryPopulationFormation } from "@automovie/geometry";
import type {
  IAutoMovieFormationSlotState,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";

import type { ISlotException } from "./ISlotException";
import type { prepareFormationSpacingOffset } from "./prepareFormationSpacingOffset";
import type { preparePopulationMatrix } from "./preparePopulationMatrix";

/**
 * Write the members that cues of their own move, after the arrangement of all, so
 * the cost follows the cues and not the size of the population. Offsets are in the
 * frame of the population; the group carries its travel and its turn.
 *
 * @param rewritten Whether the arrangement was written again, which replaces the
 *   matrices of these members and moves the centres they are measured from.
 */
export function placeSlotExceptions(
  exceptions: readonly ISlotException[],
  t: number,
  arrangement: AutoMovieGeometryPopulationFormation.IFormationArrangementSample | null,
  rewritten: boolean,
  offset: ReturnType<ReturnType<typeof prepareFormationSpacingOffset>>,
  turn: (offset: IAutoMovieVector3) => IAutoMovieVector3,
  matrix: ReturnType<typeof preparePopulationMatrix>,
): void {
  const point: THREE.Vector3 = new THREE.Vector3();
  for (const { chunk, batch } of exceptions) {
    chunk.exceptionRadius = 0;
    batch.removed = 0;
  }
  for (const exception of exceptions) {
    const { chunk, batch, index, member } = exception;
    const state: IAutoMovieFormationSlotState = exception.sample(t);
    let placement: ISlotException["placement"] = exception.placement;
    if (
      rewritten ||
      placement === null ||
      placement.present !== state.present ||
      placement.x !== state.offset.x ||
      placement.y !== state.offset.y ||
      placement.z !== state.offset.z ||
      placement.facingOffsetDeg !== state.facingOffsetDeg ||
      placement.tilt !== state.tilt
    ) {
      const designed: IAutoMovieVector3 = member.positionAt(arrangement);
      offset(designed, point).add(turn(state.offset));
      const placed: THREE.Matrix4 = matrix(
        member.slot,
        designed,
        point,
        batch.mirrored,
        state,
      );
      // The levels share the matrices.
      const [mesh] = batch.tiers.values();
      if (mesh !== undefined) {
        mesh.setMatrixAt(index, placed);
        // A hidden batch may wait many frames for an upload. A full rewrite
        // covers every slot. Otherwise check this slot's last queue position,
        // since three clears the ranges after consuming them.
        const ranges = mesh.instanceMatrix.updateRanges;
        const queued = exception.pending === undefined
          ? undefined
          : ranges[exception.pending];
        if (ranges[0]?.count !== mesh.instanceMatrix.array.length &&
          !(queued?.start === index * 16 && queued.count === 16)) {
          exception.pending = ranges.length;
          mesh.instanceMatrix.addUpdateRange(index * 16, 16);
        }
        mesh.instanceMatrix.needsUpdate = true;
      }
      placement = {
        ...state.offset,
        facingOffsetDeg: state.facingOffsetDeg,
        tilt: state.tilt,
        present: state.present,
        radius: state.present ? point.distanceTo(chunk.center) : 0,
      };
      exception.placement = placement;
    }
    if (!state.present) ++batch.removed;
    chunk.exceptionRadius = Math.max(chunk.exceptionRadius, placement.radius);
  }
}
