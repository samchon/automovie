import type * as THREE from "three";

/**
 * One original polygon section, with physical half dimensions.
 *
 * Principled implementation: Carries registered metre centre/half-extents and
 * optional actual points with independent display correspondence. Clear and
 * simple design: One section contract serves original shape selection and
 * mesh assembly. Prohibited implementation shortcuts: Optional source points
 * retain surface authority instead of being replaced by an ellipse.
 * Meaningful documentation: Gives metric centre/half dimensions, point
 * ownership and display-coordinate purpose. Efficient algorithms: This
 * section record performs no computation. Reuse equivalent work: The caller
 * shares section records where original module boundaries coincide. Bound
 * retention and release resources: The construction caller owns these
 * temporary vectors/records.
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
