import { AutoMovieGeometryPopulationFormation } from "@automovie/geometry";
import type {
  IAutoMovieFormationSlotState,
  IAutoMoviePopulationPlacement,
  IAutoMoviePopulationSlot,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";

import { MIRROR_X } from "./MIRROR_X";

/**
 * Prepare the matrix of a member's instance in the group of its population.
 *
 * The reader takes the member, the designed point where it stands now in the
 * world, that point in the group and what a cue does to this member alone. The
 * turn of the member is its own, but where a population leans with the ground, the
 * lean is that of the designed point. A member that is out of the picture has a
 * matrix of scale zero, which draws nothing and keeps the instances in place.
 *
 * Every answer is the same object, valid until the next question.
 */
export function preparePopulationMatrix(
  population: IAutoMoviePopulationPlacement,
): (
  slot: IAutoMoviePopulationSlot,
  designed: IAutoMovieVector3,
  position: THREE.Vector3,
  mirrored: boolean,
  state?: IAutoMovieFormationSlotState,
) => THREE.Matrix4 {
  const stand = AutoMovieGeometryPopulationFormation.prepareFormationSlotRotation(
    population,
  );
  const leans: boolean = (population.lean ?? 0) !== 0;
  const matrix: THREE.Matrix4 = new THREE.Matrix4();
  const turn: THREE.Quaternion = new THREE.Quaternion();
  const extra: THREE.Quaternion = new THREE.Quaternion();
  const scale: THREE.Vector3 = new THREE.Vector3();
  const up: THREE.Vector3 = new THREE.Vector3(0, 1, 0);
  return (slot, designed, position, mirrored, state) => {
    turn.copy(slot.rotation);
    if (leans && designed !== slot.position)
      turn
        .premultiply(extra.copy(stand(slot.position)).invert())
        .premultiply(extra.copy(stand(designed)));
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
    return mirrored ? matrix.premultiply(MIRROR_X) : matrix;
  };
}
