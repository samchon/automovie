import type { PhysicalPlanarPolygon } from "../collision/PhysicalPlanarPolygon";
import type { PhysicalIcpPlannerCmps } from "./PhysicalIcpPlannerCmps";
import type { PhysicalIcpPlannerSegments } from "./PhysicalIcpPlannerSegments";
import type { PhysicalIcpPlannerTools } from "./PhysicalIcpPlannerTools";

/** Types used by the disturbance solver. */
export namespace PhysicalIcpPlanner {

  /** The planner's parameters. */
  export interface IParameters extends PhysicalIcpPlannerCmps.IParameters {
    /** The swing duration, seconds. */
    swing: number;

    /** The step's transfer duration, seconds. */
    transfer: number;

    /** The final transfer duration, seconds. */
    finalTransfer: number;

    /** The share of a transfer spent before its entry corner point. */
    transferSplit: number;

    /** The share of a swing spent on the entry pivot. */
    swingSplit: number;

    /** The longest cubic across the pivot switch, seconds. */
    maximumSplineDuration: number;

    /** The least time on the exit pivot, seconds. */
    minimumTimeOnExit: number;

    /** The rate's decay duration once done, seconds; undefined for none. */
    velocityDecay: number | undefined;

    /** The support's shrink before the hold projects the centre of mass, m. */
    holdShrink: number;

    /** The capture point error under which the hold ends, metres. */
    maxErrorToStanding: number;
  }


  /** A single-support plan with two pivots per support. */
  export interface ISinglePlan {
    /** The variant. */
    kind: "single";

    /** The support foot, whose sole the plan rides on. */
    side: "left" | "right";

    /** The swing duration, the state's duration, seconds. */
    duration: number;

    /** The rate's decay duration once done, seconds; undefined for none. */
    decay: number | undefined;

    /** The segmented trajectory. */
    segments: PhysicalIcpPlannerSegments.ISegments;
  }


  /** The `input` argument of `singleSupport`. */
  export interface ISingleSupportInput {
    /** The support foot. */
    support: PhysicalIcpPlannerCmps.IFoot;

    /** The step's foot as it will land. */
    footstep: PhysicalIcpPlannerCmps.IFoot;

    /** The pendulum's natural frequency, per second. */
    omega: number;

    /** Overrides of `defaults()`. */
    parameters?: Partial<IParameters>;
  }


  /** The two sole frames on the floor. */
  export interface ISoles {
    /** The left sole. */
    left: PhysicalPlanarPolygon.IFrame;

    /** The right sole. */
    right: PhysicalPlanarPolygon.IFrame;
  }


  /** The `input` argument of `standing`. */
  export interface IStandingInput {
    /** The sole frames as STANDING begins. */
    soles: ISoles;

    /** The previous plan's last output, fixed at the state's start. */
    from: PhysicalIcpPlannerTools.IState;

    /** The target capture point and rate. */
    to: PhysicalIcpPlannerTools.IState;

    /** Overrides of `defaults()`. */
    parameters?: Partial<IParameters>;
  }


  /** A double-support plan: the hold before standing, or standing. */
  export interface ITransferPlan {
    /** The variant. */
    kind: "transfer";

    /** The transfer duration, the state's duration, seconds. */
    duration: number;

    /** The rate's decay duration once done, seconds; undefined for none. */
    decay: number | undefined;

    /** The cubic's duration, the transfer's, seconds. */
    cubicDuration: number;

    /** The cubic's start, in the coordinates of the frame it rides on. */
    initial: ITransferPlanInitial;

    /** The cubic's end, likewise. */
    final: ITransferPlanFinal;

    /**
     * The mid-feet frame as the plan was made.
     *
     * Its forward axis stays if the soles ever coincide.
     */
    fallback: PhysicalPlanarPolygon.IFrame;
  }


  /** A frame a double-support plan's end rides on. */
  export type IAttachment = "left" | "right" | "midFeet";


  /** The `input` argument of `toStanding`. */
  export interface IToStandingInput {
    /** The two feet in contact. */
    feet: IToStandingInputFeet;

    /** The step's support side, the transfer-from sole. */
    support: "left" | "right";

    /** The last desired capture point of single support. */
    desired: PhysicalIcpPlannerTools.IFloor;

    /** The centre of mass on the floor. */
    center: PhysicalIcpPlannerTools.IFloor;

    /** Overrides of `defaults()`. */
    parameters?: Partial<IParameters>;
  }


  /** The initial object of {@link ITransferPlan}. */
  export interface ITransferPlanInitial {
    /** The frame the cubic's start rides on. */
    frame: IAttachment;
    /** The capture point and its rate at the start, in that frame. */
    state: PhysicalIcpPlannerTools.IAttached;
  }


  /** The final object of {@link ITransferPlan}. */
  export interface ITransferPlanFinal {
    /** The frame the cubic's end rides on. */
    frame: IAttachment;
    /** The capture point and its rate at the end, in that frame. */
    state: PhysicalIcpPlannerTools.IAttached;
  }


  /** The `feet` of the `input` argument of `toStanding`. */
  export interface IToStandingInputFeet {
    /** The left foot in contact. */
    left: PhysicalIcpPlannerCmps.IFoot;

    /** The right foot in contact. */
    right: PhysicalIcpPlannerCmps.IFoot;
  }
}
