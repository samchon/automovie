import type { PhysicalPlanarPolygon } from "../collision/PhysicalPlanarPolygon";

/** Types used by the disturbance solver. */
export namespace PhysicalIcpPlannerTools {
  /** A point or vector on the floor: world x and z. */
  export interface IFloor {
    /** World x. */
    x: number;

    /** World z. */
    z: number;
  }


  /** A capture point and its rate. */
  export interface IState {
    /** The capture point, metres. */
    position: IFloor;

    /** Its rate, metres per second. */
    velocity: IFloor;
  }


  /** The `input` argument of `cornerPoints`. */
  export interface ICornerPointsInput {
    /** The entry pivots, one more than the corner pairs. */
    entries: readonly IFloor[];

    /** The exit pivots, one more than the corner pairs. */
    exits: readonly IFloor[];

    /** Each step's swing duration, seconds; undefined for no swing. */
    swings: readonly (number | undefined)[];

    /** Each step's swing split, the share of the swing on the entry pivot. */
    swingSplits: readonly number[];

    /** The transfer durations, seconds, one more than the steps. */
    transfers: readonly number[];

    /** Each transfer's split, the share of the transfer before it. */
    transferSplits: readonly number[];

    /** The number of corner pairs. */
    count: number;

    /** The pendulum's natural frequency, per second. */
    omega: number;
  }


  /** The result of `cornerPoints`. */
  export interface ICornerPointsResult {
    /** Each single support's entry corner; undefined where skipped. */
    entries: (IFloor | undefined)[];

    /** Each single support's exit corner; undefined where skipped. */
    exits: (IFloor | undefined)[];
  }


  /** A capture point and its rate in a frame's own coordinates. */
  export interface IAttached {
    /** The point in the frame, x forward and y to the left, metres. */
    position: PhysicalPlanarPolygon.IPoint;

    /** Its rate in the frame, metres per second. */
    velocity: PhysicalPlanarPolygon.IPoint;
  }


  /** A cubic per axis from an initial to a final point and rate. */
  export interface ICubic {
    /** The cubic's duration, seconds. */
    duration: number;

    /** The initial point. */
    initial: IFloor;

    /** The initial rate. */
    initialVelocity: IFloor;

    /** The final point. */
    final: IFloor;

    /** The final rate. */
    finalVelocity: IFloor;
  }
}
