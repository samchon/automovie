import type * as THREE from "three";

/** What the maps of a sun are fitted to; every place is in the light's axes. */
export interface IPlanSunShadowProps {
  /** The four corners of the camera's near plane. */
  nearCorners: readonly THREE.Vector3[];

  /** The corners of its far plane, in the same order. */
  farCorners: readonly THREE.Vector3[];

  /** Where view depth is zero. */
  eye: THREE.Vector3;

  /** Unit direction of view. */
  forward: THREE.Vector3;

  /** Bounds of what can throw a shadow, null when some are not known. */
  casters: readonly THREE.Sphere[] | null;

  /** Bounds of what can receive one, null when some are not known. */
  receivers: readonly THREE.Sphere[] | null;

  /** Texels along one side of a map. */
  resolution: number;
}
