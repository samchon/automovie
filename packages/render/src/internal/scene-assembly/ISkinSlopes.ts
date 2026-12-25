import type * as THREE from "three";

/** How the weights of one skin change along its surface at rest, as a texture. */
export interface ISkinSlopes {
  /** The texture that the vertex shader reads. */
  readonly texture: THREE.DataArrayTexture;

  /** Work the slopes out for other places of the vertices at rest. */
  readonly write: (positions: ArrayLike<number>) => void;

  /** Release the texture. */
  readonly dispose: () => void;
}
