import type * as THREE from "three";

/** How this package holds a directional light at a place in the world. */
export interface IDirectionalAnchor {
  /**
   * The place, or null for the unit vector against its light, from which
   * three.js reads a sun's direction.
   */
  anchor: THREE.Vector3 | null;

  /** The host's matrix updater, put back when the light is let go. */
  update: () => void;
}
