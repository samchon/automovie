import type * as THREE from "three";

/** One shadow map of a sun, over one range of depth before the camera. */
export interface ISunShadowPart {
  /** View depth in metres where the part begins to be read. */
  begin: number;

  /** View depth where the next part starts to take over. */
  fade: number;

  /** View depth where the part ends. */
  end: number;

  /**
   * Middle of the map's near side, in the light's axes: x and y across the
   * light, z toward it.
   */
  centre: THREE.Vector3;

  /** Half the side of the square map, metres. */
  half: number;

  /** Metres the map reaches along the light. */
  depth: number;

  /** Side of one texel, metres. */
  texel: number;
}
