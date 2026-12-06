import type * as THREE from "three";

/** One drawn prop frame or part and the packed entry that places it. */
export interface IScenePropBinding {
  /** The object the entry places. */
  target: THREE.Object3D;

  /** The entry's first packed value within a frame. */
  offset: number;
}
