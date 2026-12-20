import type { PhysicalPlanarPolygon } from "../collision/PhysicalPlanarPolygon";
import type { PhysicalGlitchFilter } from "./PhysicalGlitchFilter";

/** Types used by the disturbance solver. */
export namespace PhysicalPushRecovery {
  /** The module's state across controller updates. */
  export interface IState {
    /** A footstep has been projected into the capture region this swing. */
    recovering: boolean;

    /** The swing is a recovery from a fall out of double support. */
    fall: boolean;

    /** The capture point is back near its plan over `SAFE_WINDOW` updates. */
    safe: PhysicalGlitchFilter.IState;

    /** The capture point's error from its plan exceeds `ICP_ERROR_THRESHOLD`. */
    large: boolean;
  }


  /** This controller's update period and the reference controller's. */
  export interface IPeriods {
    /** This controller's update period, seconds. */
    dt: number;

    /** The reference controller's period, seconds, timing the safe window. */
    period: number;
  }


  /** The input of `prepareDoubleSupport`'s update. */
  export interface IDoubleSupportInput {
    /** The module's state. */
    state: Readonly<IState>;

    /** The capture point, in the input's horizontal frame. */
    capture: PhysicalPlanarPolygon.IPoint;

    /** The capture point's plan, in the same frame. */
    desired: PhysicalPlanarPolygon.IPoint;

    /** The support polygon, clockwise, in the same frame. */
    support: readonly PhysicalPlanarPolygon.IPoint[];

    /** The polygon's prepared containment test, when the stance is fixed. */
    inside?(point: PhysicalPlanarPolygon.IPoint): boolean;

    /** Each foot's outline centroid; a biped's left first, winning ties. */
    feet: readonly PhysicalPlanarPolygon.IPoint[];
  }


  /** The result of `prepareDoubleSupport`'s update. */
  export interface IDoubleSupportResult {
    /** The module's next state. */
    state: IState;

    /** The foot to swing, other than the closest, when falling. */
    swing?: number;
  }


  /** A trial time and the region it qualified on, if it qualified. */
  export interface ISwingTime {
    /** The selected trial time, or the fallback when none qualified. */
    time: number;

    /** The region `time` qualified on, or undefined for the fallback. */
    region: PhysicalPlanarPolygon.IPoint[] | undefined;
  }


  /** The `input` argument of `singleSupport`. */
  export interface ISingleSupportInput {
    /** The module's state. */
    state: Readonly<IState>;

    /** The capture point, in one horizontal frame with its plan. */
    capture: PhysicalPlanarPolygon.IPoint;

    /** The capture point's plan, in the same frame. */
    desired: PhysicalPlanarPolygon.IPoint;
  }
}
