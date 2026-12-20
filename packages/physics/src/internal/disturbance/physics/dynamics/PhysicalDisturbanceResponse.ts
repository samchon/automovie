import type { PhysicalPlanarPolygon } from "../collision/PhysicalPlanarPolygon";
import type { PhysicalSupportSpanContacts } from "../contact/PhysicalSupportSpanContacts";
import type { PhysicalIcpPlanner } from "../solver/PhysicalIcpPlanner";
import type { PhysicalIcpPlannerTools } from "../solver/PhysicalIcpPlannerTools";
import type { PhysicalBalanceTypes } from "./PhysicalBalanceTypes";
import type { PhysicalDisturbanceFollow } from "./PhysicalDisturbanceFollow";
import type { PhysicalDisturbanceForm } from "./PhysicalDisturbanceForm";
import type { PhysicalPushRecovery } from "./PhysicalPushRecovery";

/** Types used by the disturbance solver. */
export namespace PhysicalDisturbanceResponse {

  /** The response being laid: its constants, its record and its state. */
  export interface IResponse {
    /** The state just after the first push and the pushes after it. */
    input: PhysicalBalanceTypes.IPrepareDisturbanceSpanInput;

    /** The pendulum's rate, per second. */
    omega: number;

    /** The first push, local seconds. */
    t0: number;

    /** The authored capture point and its rate. */
    authored: PhysicalIcpPlannerTools.IState;

    /** The closed-form pieces laid so far. */
    pieces: PhysicalDisturbanceFollow.IPreparedPiece[];

    /** The branch points passed so far. */
    branches: PhysicalBalanceTypes.IPrepareDisturbanceSpanBranch[];

    /** The pushes still to come, in time order. */
    pushes: PhysicalBalanceTypes.IPrepareDisturbanceSpanPush[];

    /** The policy's reaction time, seconds. */
    reaction: number;

    /** The transfer to standing's exit error, metres. */
    tolerance: number;

    /** The ICP controller's across gain. */
    across: number;

    /** The push recovery's double-support update. */
    doubleSupport: (
      input: PhysicalPushRecovery.IDoubleSupportInput,
    ) => PhysicalPushRecovery.IDoubleSupportResult;

    /** Nominal swing trial times, in policy order. */
    swingTimes: readonly number[];

    /** Geometry of the currently planted limbs. */
    support: IPreparedSupport;

    /** The plan and support already bound to an interval solver. */
    motion: PhysicalDisturbanceFollow.IPreparedFollow;

    /** Where each foot stands. */
    placed: PhysicalBalanceTypes.IPrepareDisturbanceSpanFoot[];

    /** Each swing's cubic. */
    swings: PhysicalDisturbanceFollow.ISwing[];

    /** Which limbs stand on the floor from when. */
    contacts: IResponseContact[];

    /**
     * The two sides a plan rides on after a step, in lateral order.
     *
     * The stance, its planted limbs merged (`merge`), and the stepping limb.
     */
    pair: IResponsePair | undefined;

    /** The capture point and centre of mass now. */
    state: PhysicalDisturbanceForm.IState;

    /** Now, local seconds. */
    t: number;

    /** The phase now. */
    mode: PhysicalDisturbanceForm.IPiece["phase"];

    /** When the capture point left the support, if it has. */
    outside: number | undefined;

    /** The push recovery's state. */
    recovery: PhysicalPushRecovery.IState;

    /** The step a fall triggers: when, and which limb swings. */
    trigger: IResponseTrigger | undefined;

    /** The step being taken. */
    step: IStep | undefined;

    /** The transfer to standing's plan and its exit. */
    hold: IResponseHold | undefined;

    /** The standing cubic's end, local seconds. */
    standingEnd: number | undefined;

    /** The last footstep laid. */
    footstep: PhysicalBalanceTypes.IPrepareDisturbanceSpanResult["footstep"];

    /** When the response fell, if it did. */
    fallen: number | undefined;
  }


  /** Fixed geometry until the next contact change. */
  export interface IPreparedSupport {
    /** The convex hull of every foot's outline. */
    polygon: readonly PhysicalPlanarPolygon.IPoint[];

    /** Each foot's outline, in the feet's order. */
    outlines: readonly PhysicalSupportSpanContacts.IContact[];

    /** Whether a floor point lies inside `polygon`. */
    inside(point: PhysicalPlanarPolygon.IPoint): boolean;

    /** Each foot's centroid; the hull's centroid for a single foot. */
    centers: readonly PhysicalPlanarPolygon.IPoint[];

    /** Bind a reference to this support. */
    follow(reference: PhysicalDisturbanceForm.IReference):
      PhysicalDisturbanceFollow.IPreparedFollow;
  }


  /** The result of `attempt`. */
  export interface IAttemptResult {
    /** Whether the swing sole holds the touchdown capture point in reach. */
    holds: boolean;

    /** Whether the candidate has a preferred swing time to step in. */
    capturable: boolean;
  }

  /** The step a single-support plan rides on. */
  export interface IStep {
    /** The stance's planted limbs merged into one support (`merge`). */
    support: PhysicalBalanceTypes.IPrepareDisturbanceSpanFoot;

    /** The stance's planted limbs. */
    stance: PhysicalBalanceTypes.IPrepareDisturbanceSpanFoot[];

    /** The stance's planted limbs' places in `IResponse.placed`. */
    planted: number[];

    /** The swinging limb. */
    swing: PhysicalBalanceTypes.IPrepareDisturbanceSpanFoot;

    /** The swinging limb's place in `IResponse.placed`. */
    limb: number;

    /** The footstep, a world floor point. */
    target: PhysicalIcpPlannerTools.IFloor;

    /** The active swing in the action clock. */
    flight: PhysicalDisturbanceFollow.ISwing;

    /** The touchdown, local seconds. */
    touchdown: number;

    /** The single-support plan to the footstep. */
    plan: PhysicalIcpPlanner.ISinglePlan;

    /** Plan again on this step's fixed support if a push changes its landing. */
    planAt: (
      target: PhysicalIcpPlannerTools.IFloor,
      duration: number,
    ) => PhysicalIcpPlanner.ISinglePlan;

    /** Read the same stance's reach from a new centre and capture point. */
    reachable: (
      state: PhysicalDisturbanceForm.IState,
    ) => (remaining: number) => PhysicalPlanarPolygon.IPoint[];

    /** Whether the footstep lies in the capture region. */
    viable: boolean;
  }


  /** The two sides a plan rides on after a step, by lateral order. */
  export interface IResponsePair {
    /** The left side's foot. */
    left: PhysicalBalanceTypes.IPrepareDisturbanceSpanFoot;

    /** The right side's foot. */
    right: PhysicalBalanceTypes.IPrepareDisturbanceSpanFoot;

    /** The final pivot where this pair stands at rest. */
    target: PhysicalIcpPlannerTools.IState;
  }


  /** One element of `contacts` of `IResponse`. */
  export interface IResponseContact {
    /** When this set of limbs starts standing, local seconds. */
    start: number;

    /** The places in `IResponse.placed` of the limbs standing on the floor. */
    feet: number[];

    /** The world contact outlines, in the same order. */
    outlines: readonly PhysicalSupportSpanContacts.IContact[];
  }


  /** The step a fall triggers. */
  export interface IResponseTrigger {
    /** When the step starts, local seconds. */
    time: number;

    /** The swinging limb's place in `IResponse.placed`. */
    swing: number;
  }


  /** The transfer to standing: its plan and when it ends. */
  export interface IResponseHold {
    /** When the transfer ends, local seconds. */
    done: number;

    /**
     * Whether the capture-point error was checked at the transfer's end.
     *
     * The check extends the transfer once by the error's decay time.
     */
    checked: boolean;
  }
}
