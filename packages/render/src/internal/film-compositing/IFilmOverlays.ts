import type * as THREE from "three";

/** What a film draws after its response, and the layers that the rest of the scene uses. */
export interface IFilmOverlays {
  /** Each display overlay with its layer mask. */
  masks: ReadonlyMap<THREE.Object3D, number>;

  /** The layers of every object that is no overlay, together. */
  used: number;
}
