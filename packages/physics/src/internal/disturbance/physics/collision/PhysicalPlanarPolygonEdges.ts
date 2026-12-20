import type { PhysicalPlanarPolygon } from "./PhysicalPlanarPolygon";

/** Types used by the disturbance solver. */
export namespace PhysicalPlanarPolygonEdges {

  /** The result of `prepareNearestOnSegment`'s reader. */
  export interface INearestOnSegmentResult {
    /** The nearest point of the segment. */
    nearest: PhysicalPlanarPolygon.IPoint;

    /** Its distance from the point, metres. */
    distance: number;
  }


  /** The result of `prepareBoundary`'s reader. */
  export interface IBoundaryResult {
    /** The nearest boundary point. */
    nearest: PhysicalPlanarPolygon.IPoint;

    /** Its distance from the point, metres. */
    distance: number;
  }


  /** The result of `prepareLineOfSight`'s reader. */
  export interface ILineOfSightResult {
    /** The vertex beginning the first visible edge after an invisible one. */
    start: number;

    /** The vertex beginning the first invisible edge after a visible one. */
    end: number;
  }
}
