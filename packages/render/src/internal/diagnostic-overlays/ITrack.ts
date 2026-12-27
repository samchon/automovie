import * as THREE from "three";

/** One path that a trail follows, with the object last found there. */
export interface ITrack {
  path: string;
  object: THREE.Object3D | undefined;
}
