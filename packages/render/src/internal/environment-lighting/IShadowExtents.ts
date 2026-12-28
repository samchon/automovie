import type * as THREE from "three";

/** World spheres of the two roles seen so far, in scene order. */
export interface IShadowExtents {
  /** Null when one of them has no known bounds. */
  casters: THREE.Sphere[] | null;

  /** Null when one of them has no known bounds. */
  receivers: THREE.Sphere[] | null;
}
