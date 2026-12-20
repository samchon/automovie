import type { IPhysicalDisturbanceFollowState } from "../../internal/physical-disturbance/IPhysicalDisturbanceFollowState";
import type { PhysicalPlanarPolygon } from "../collision/PhysicalPlanarPolygon";
import type { PhysicalSupportSpanContacts } from "../contact/PhysicalSupportSpanContacts";
import type { PhysicalIcpPlannerTools } from "../solver/PhysicalIcpPlannerTools";
import type { PhysicalBalanceTypes } from "./PhysicalBalanceTypes";
import type { PhysicalDisturbanceForm } from "./PhysicalDisturbanceForm";

/** Types used by the disturbance solver. */
export namespace PhysicalDisturbanceFollow {

  /** The result of `follow`. */
  export interface IFollowResult {
    /** The interval's pieces in time order. */
    pieces: IPreparedPiece[];

    /** The state at the interval's end. */
    state: PhysicalDisturbanceForm.IState;
  }


  /** An authored piece and its two prepared readers. */
  export interface IPreparedPiece extends PhysicalDisturbanceForm.IPiece {
    /** The piece's capture point and rate at second `t`. */
    capture(t: number): PhysicalIcpPlannerTools.IState;

    /** The piece's centre of mass on the floor at second `t`. */
    center(t: number): PhysicalIcpPlannerTools.IFloor;
  }


  /** A swing foot's cubic to its footstep. */
  export interface ISwing {
    /** The swinging foot's place in the response's feet. */
    limb: number;

    /** When the cubic starts and lands, local seconds. */
    start: number;

    /** When it lands. */
    end: number;

    /** Where and how fast the foot is as the cubic starts. */
    from: PhysicalIcpPlannerTools.IState;

    /** The footstep. */
    to: PhysicalIcpPlannerTools.IFloor;

    /** The foot's world position and velocity in the action clock. */
    at(t: number): PhysicalIcpPlannerTools.IState;
  }


  /** The fixed-reference evaluator and its interval solver. */
  export interface IPreparedFollow {
    /** The reference's capture point and rate at second `t`. */
    at(t: number): PhysicalIcpPlannerTools.IState;

    /** Follow the reference from a state over an interval, as `follow`. */
    follow(input: IPhysicalDisturbanceFollowState): IFollowResult;
  }


  /** One element of the `split` argument of `prepareCrossing`'s reader. */
  export interface ICrossingSplitItem {
    /** The error term's direction and size (`decompose`). */
    b: PhysicalIcpPlannerTools.IFloor;

    /** The controller gain on this term; the pivot gains `1 + gain`. */
    gain: number;
  }


  /** One element of the `split` argument of `prepareReentry`'s reader. */
  export interface IReentrySplitItem {
    /** The error term's direction and size (`decompose`). */
    b: PhysicalIcpPlannerTools.IFloor;

    /** The controller gain on this term; the pivot gains `1 + gain`. */
    gain: number;
  }


  /** The `input` argument of `follow`. */
  export interface IFollowInput {
    /** The walking state every piece carries. */
    phase: PhysicalDisturbanceForm.IPiece["phase"];

    /** The plan's capture point the controller tracks. */
    reference: PhysicalDisturbanceForm.IReference;

    /**
     * The support polygon in the frame of `world()`.
     *
     * Fewer than three points never hold the pivot.
     */
    support: readonly PhysicalPlanarPolygon.IPoint[];

    /** When the interval starts, local seconds. */
    start: number;

    /** When the interval ends, local seconds. */
    end: number;

    /** The capture point at the start. */
    xi: PhysicalIcpPlannerTools.IFloor;

    /** The centre of mass at the start. */
    c: PhysicalIcpPlannerTools.IFloor;

    /** The pendulum's natural frequency, per second. */
    omega: number;
  }


  /** The `input` argument of `prepareSpan`. */
  export interface ISpanInput {
    /** The response's closed-form pieces in time order. */
    pieces: readonly IPreparedPiece[];

    /** The span's branch points in time order, returned as given. */
    branches: PhysicalBalanceTypes.IPrepareDisturbanceSpanBranch[];

    /** The last recovery step, if the response steps. */
    footstep: PhysicalBalanceTypes.IPrepareDisturbanceSpanResult["footstep"];

    /** The stated disturbance: its omega, mass, gravity, floor and centre. */
    input: PhysicalBalanceTypes.IPrepareDisturbanceSpanInput;

    /** When the body is handed back to the physics, local seconds. */
    end: number;

    /** Each foot's endpoint on the floor at a time, in the feet's order. */
    feet: readonly ((t: number) => PhysicalIcpPlannerTools.IFloor)[];

    /** Each contact change, with the outlines of the feet it keeps planted. */
    contacts: readonly ISpanContact[];
  }


  /** A contact key and the outlines holding until the next key. */
  export interface ISpanContact {
    /** The second the contact change takes effect. */
    start: number;

    /** The outlines of the planted feet until the next key. */
    outlines: readonly PhysicalSupportSpanContacts.IContact[];

  }
}
