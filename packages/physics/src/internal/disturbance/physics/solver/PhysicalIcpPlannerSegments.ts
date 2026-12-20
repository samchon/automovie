import type { PhysicalPlanarPolygon } from "../collision/PhysicalPlanarPolygon";
import type { PhysicalIcpPlannerTools } from "./PhysicalIcpPlannerTools";

/** Types used by the disturbance solver. */
export namespace PhysicalIcpPlannerSegments {

  /** The `input` argument of `initialize`. */
  export interface IInitializeInput {
    /** The pendulum's natural frequency, per second. */
    omega: number;

    /** The time on the entry pivot, seconds. */
    onInitial: number;

    /** The time on the exit pivot, seconds. */
    onFinal: number;

    /** The longest cubic across the pivot switch, seconds. */
    maximumSplineDuration: number;

    /** The least time left on the exit pivot after the cubic, seconds. */
    minimumTimeOnFinal: number;

    /** The initial capture point. */
    initialIcp: PhysicalIcpPlannerTools.IFloor;

    /** The exit corner point. */
    finalCorner: PhysicalIcpPlannerTools.IFloor;

    /** The entry pivot. */
    initialCmp: PhysicalIcpPlannerTools.IFloor;

    /** The exit pivot. */
    finalCmp: PhysicalIcpPlannerTools.IFloor;

    /** The support sole's frame as the plan is made. */
    sole: PhysicalPlanarPolygon.IFrame;
  }


  /** The initialized trajectory. */
  export interface ISegments {
    /** The pendulum's rate, per second. */
    omega: number;

    /** The single support's duration, seconds. */
    total: number;

    /** When the cubic starts, seconds into single support. */
    startOfSpline: number;

    /** When it ends. */
    endOfSpline: number;

    /** The boundary points in the support sole's coordinates. */
    sole: ICopies<PhysicalPlanarPolygon.IPoint, PhysicalIcpPlannerTools.IAttached>;

    /** The boundary points on the floor. */
    world: ICopies<PhysicalIcpPlannerTools.IFloor, PhysicalIcpPlannerTools.IState>;
  }

  /** The trajectory's boundary points in one frame's coordinates. */
  export interface ICopies<Point, State> {
    /** The capture point at the start of single support. */
    initialIcp: Point;

    /** The entry pivot. */
    initialCmp: Point;

    /** The exit pivot. */
    finalCmp: Point;

    /** The cubic's start state. */
    start: State;

    /** The cubic's end state. */
    end: State;
  }
}
