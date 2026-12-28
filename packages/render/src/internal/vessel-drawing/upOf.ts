import type { IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";

import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import { strengthOf } from "./strengthOf";

/**
 * Which way is up against a free fall of the world, in the axes of an object that stands
 * where it is drawn now. Without any fall it is the Y axis of the world.
 */
export function upOf(
  object: THREE.Object3D,
  gravity: IAutoMovieVector3,
): THREE.Vector3 {
  updateWorldPlacement(object);
  const pull: number = strengthOf(gravity);
  const x: number = pull === 0 ? 0 : -gravity.x / pull;
  const y: number = pull === 0 ? 1 : -gravity.y / pull;
  const z: number = pull === 0 ? 0 : -gravity.z / pull;
  const { elements }: THREE.Matrix4 = object.matrixWorld;
  // The height in the world grows along this row, whatever the scale of the object is.
  const height = (column: number): number =>
    x * elements[column]! + y * elements[column + 1]! + z * elements[column + 2]!;
  return new THREE.Vector3(height(0), height(4), height(8)).normalize();
}
