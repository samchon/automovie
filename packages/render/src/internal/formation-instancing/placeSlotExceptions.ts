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
 * frame of the population; the group carries its travel and its turn. The arrangement
 * leaves on each member where it stands, so no ground is searched here.
 *
 * @param rewritten Whether the arrangement was written again, which replaces the
 *   matrices of these members and moves the centres they are measured from.
 * @param carries The motion in the group of what carries a member now, by its slot.
 *   It is applied after the cues. A slot that is not listed is carried by nothing.
 */
export function placeSlotExceptions(
  exceptions: readonly ISlotException[],
  t: number,
  rewritten: boolean,
  offset: ReturnType<ReturnType<typeof prepareFormationSpacingOffset>>,
  turn: (offset: IAutoMovieVector3) => IAutoMovieVector3,
  matrix: ReturnType<typeof preparePopulationMatrix>,
  carries?: ReadonlyMap<number, THREE.Matrix4>,
): void {
  const point: THREE.Vector3 = new THREE.Vector3();
  for (const { chunk, batch } of exceptions) {
    chunk.exceptionRadius = 0;
    batch.removed = 0;
  }
  for (const exception of exceptions) {
    const { chunk, batch, index, member } = exception;
    const state: IAutoMovieFormationSlotState = exception.sample(t);
    const carry: THREE.Matrix4 | undefined = carries?.get(member.slot.slot);
    let placement: ISlotException["placement"] = exception.placement;
    if (
      rewritten ||
      placement === null ||
      placement.present !== state.present ||
      !Object.is(placement.x, state.offset.x) ||
      !Object.is(placement.y, state.offset.y) ||
      !Object.is(placement.z, state.offset.z) ||
      !Object.is(placement.facingOffsetDeg, state.facingOffsetDeg) ||
      !Object.is(placement.tiltX, state.tilt?.x) ||
      !Object.is(placement.tiltY, state.tilt?.y) ||
      !Object.is(placement.tiltZ, state.tilt?.z) ||
      !Object.is(placement.tiltW, state.tilt?.w) ||
      (carry === undefined
        ? placement.carry !== undefined
        : placement.carry?.equals(carry) !== true)
    ) {
      const { standing } = member;
      offset(standing.position, point).add(turn(state.offset));
      const placed: THREE.Matrix4 = matrix(
        member.slot,
        standing.turn,
        point,
        batch.mirrored,
        state,
        carry,
      );
      if (carry !== undefined) point.applyMatrix4(carry);
      // The levels share the matrices.
      const [mesh] = batch.tiers.values();
      if (mesh !== undefined) {
        mesh.setMatrixAt(index, placed);
        // Three keeps separate bounds per tier for sorting and ray casting.
        if (!rewritten)
          for (const tier of batch.tiers.values()) {
            tier.boundingBox = null;
            tier.boundingSphere = null;
          }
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
        tiltX: state.tilt?.x,
        tiltY: state.tilt?.y,
        tiltZ: state.tilt?.z,
        tiltW: state.tilt?.w,
        carry,
        present: state.present,
        radius: state.present ? point.distanceTo(chunk.center) : 0,
      };
      exception.placement = placement;
    }
    if (!state.present) ++batch.removed;
    chunk.exceptionRadius = Math.max(chunk.exceptionRadius, placement.radius);
  }
}
