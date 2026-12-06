import * as THREE from "three";

/** The solid angle one triangle subtends at the prepared point, steradians. */
export type ITriangleAngle = (
  a: THREE.Vector3,
  b: THREE.Vector3,
  c: THREE.Vector3,
) => number;
