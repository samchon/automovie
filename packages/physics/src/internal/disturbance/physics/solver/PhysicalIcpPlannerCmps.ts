import type { PhysicalPlanarPolygon } from "../collision/PhysicalPlanarPolygon";
import type { PhysicalIcpPlannerTools } from "./PhysicalIcpPlannerTools";

/** Types used by the disturbance solver. */
export namespace PhysicalIcpPlannerCmps {
  /** A foot on the floor. */
  export interface IFoot {
    /** Which foot, for the sign of the inside offsets. */
    side: "left" | "right";

    /** The sole frame on the floor. */
    frame: PhysicalPlanarPolygon.IFrame;

    /** The support polygon's vertices in the sole frame, any order, metres. */
    polygon: readonly PhysicalPlanarPolygon.IPoint[];
  }


  /** The pivot parameters. */
  export interface IParameters {
    /** The entry pivot's forward and inside offset from the centroid, m. */
    entryOffset: PhysicalPlanarPolygon.IPoint;

    /** The exit pivot's offset, forward and inside, metres. */
    exitOffset: PhysicalPlanarPolygon.IPoint;

    /** The entry pivot's forward offset bounds, metres. */
    entryBounds: IBounds;

    /** The exit pivot's forward offset bounds, metres. */
    exitBounds: IBounds;

    /** The share of the step length added to the forward offset. */
    stepLengthFactor: number;

    /** How far inside the foot's edges a pivot stays, metres. */
    safeDistance: number;

    /**
     * Where the final pivot sits from the first foot's centroid to the next.
     *
     * 0.5 is the feet's joint centroid.
     */
    chicken: number;
  }


  /** Prepared entry pivot and the exit pivot toward a particular landing. */
  export interface IPreparedStep {
    /** The entry pivot on the floor. */
    entry: PhysicalIcpPlannerTools.IFloor;

    /** The exit pivot toward the upcoming landing. */
    exit(upcoming: PhysicalIcpPlannerTools.IFloor):
      PhysicalIcpPlannerTools.IFloor;
  }


  /** A closed interval. */
  export interface IBounds {
    /** The least value. */
    min: number;

    /** The greatest value. */
    max: number;
  }
}
