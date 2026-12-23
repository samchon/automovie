import type * as THREE from "three";

/** Uniform values of one material drawn as a cartoon. */
export interface ICartoonCells {
  /** What a shadow multiplies the lit colour by. */
  readonly automovieCartoonShadow: THREE.IUniform<THREE.Color>;

  /** Centre of a mass in its mesh's frame, metres. */
  readonly automovieCartoonCentre: THREE.IUniform<THREE.Vector3>;

  /** Half of a mass's size along each axis of its mesh, metres. */
  readonly automovieCartoonHalf: THREE.IUniform<THREE.Vector3>;
}
