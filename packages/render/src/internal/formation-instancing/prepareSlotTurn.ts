import { AutoMovieGeometryPopulationFormation } from "@automovie/geometry";
import type {
  IAutoMovieCompiledFormation,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";

/**
 * Prepare the group-local rotation of a member standing at a designed world
 * point. Every answer is the same object, valid until the next question.
 */
export function prepareSlotTurn(
  formation: IAutoMovieCompiledFormation,
): (point: IAutoMovieVector3) => THREE.Quaternion {
  const read: (point: IAutoMovieVector3) => IAutoMovieQuaternion =
    AutoMovieGeometryPopulationFormation.prepareFormationSlotRotation(formation);
  const turn: THREE.Quaternion = new THREE.Quaternion();
  function write({ x, y, z, w }: IAutoMovieQuaternion): THREE.Quaternion {
    return turn.set(x, y, z, w);
  }
  if ((formation.lean ?? 0) === 0) {
    write(read(formation.anchor));
    return (): THREE.Quaternion => turn;
  }
  return (point: IAutoMovieVector3): THREE.Quaternion => write(read(point));
}
