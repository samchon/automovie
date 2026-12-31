import type {
  IAutoMovieFormationSlotState,
  IAutoMoviePopulationSlot,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import * as THREE from "three";

import { MIRROR_X } from "./MIRROR_X";

/**
 * Prepare the matrix of a member's instance in the group of its population.
 *
 * The reader takes the member, the change of its lean where it stands now or null
 * at rest, that point in the group, what a cue does to this member alone and the
 * motion in the group of what carries it. A member that is out of the picture has
 * a matrix of scale zero, which draws nothing and keeps the instances in place.
 *
 * Every answer is the same object, valid until the next question.
 */
export function preparePopulationMatrix(): (
  slot: IAutoMoviePopulationSlot,
  lean: IAutoMovieQuaternion | null,
  position: THREE.Vector3,
  mirrored: boolean,
  state?: IAutoMovieFormationSlotState,
  carry?: THREE.Matrix4,
) => THREE.Matrix4 {
  const matrix: THREE.Matrix4 = new THREE.Matrix4();
  const turn: THREE.Quaternion = new THREE.Quaternion();
  const extra: THREE.Quaternion = new THREE.Quaternion();
  const scale: THREE.Vector3 = new THREE.Vector3();
  const up: THREE.Vector3 = new THREE.Vector3(0, 1, 0);
  return (slot, lean, position, mirrored, state, carry) => {
    turn.copy(slot.rotation);
    if (lean !== null) turn.premultiply(extra.copy(lean));
    if (state !== undefined) {
      turn.multiply(
        extra.setFromAxisAngle(
          up,
          THREE.MathUtils.degToRad(state.facingOffsetDeg),
        ),
      );
      if (state.tilt !== undefined) turn.multiply(extra.copy(state.tilt));
    }
    if (state?.present === false) scale.setScalar(0);
    else scale.copy(slot.scale3);
    matrix.compose(position, turn, scale);
    if (carry !== undefined) matrix.premultiply(carry);
    return mirrored ? matrix.premultiply(MIRROR_X) : matrix;
  };
}
