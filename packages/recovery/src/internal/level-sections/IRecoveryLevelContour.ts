import type { IAutoMovieMeshPlaneIntersection } from "@automovie/interface";

/**
 * One cut curve of a mesh at a height, seen from below or from above.
 *
 * A closed contour runs with the material on its left as seen along the axis.
 */
export interface IRecoveryLevelContour {
  /** Whether the curve returns to its first point. */
  closed: boolean;

  /**
   * The points in order. A mesh vertex at the height appears as itself, and
   * neighbours are distinct. One point alone is the tip of a cone.
   */
  points: IAutoMovieMeshPlaneIntersection[];

  /** The number of each point, equal for the same place seen from both sides. */
  nodes: number[];

  /**
   * For an open curve, the two corners of the mesh edge over which it leaves the
   * mesh at its first and at its last point. Both ends can lie in one vertex, as
   * at the corner of a hole, and only these edges tell them apart.
   */
  rims?: [[number, number], [number, number]];

  /** The source faces the curve runs through. */
  faces: Set<number>;

  /** Those of them just below, where `faces` holds both sides of a height. */
  below?: Set<number>;
}
