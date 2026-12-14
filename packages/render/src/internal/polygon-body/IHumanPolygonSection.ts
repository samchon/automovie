import type * as THREE from "three";

/**
 * One original polygon section, with physical half dimensions.
 */
export interface IHumanPolygonSection {
  /**
   * Centre in the skeleton's registered rest frame.
   */
  centre: THREE.Vector3;

  /**
   * Half dimension along the section's first in-plane axis.
   */
  depth: number;

  /**
   * Half dimension along its second in-plane axis.
   */
  breadth: number;

  /**
   * Actual registered points when a source section owns the shape and phase.
   */
  points?: THREE.Vector3[];

  /**
   * Separate front-anchored projected polygon arclength for display joining.
   */
  displayCoordinates?: readonly number[];
}
