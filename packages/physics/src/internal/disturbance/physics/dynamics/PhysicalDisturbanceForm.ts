import type { PhysicalIcpPlannerTools } from "../solver/PhysicalIcpPlannerTools";
import type { PhysicalBalanceTypes } from "./PhysicalBalanceTypes";

/** Types used by the disturbance solver. */
export namespace PhysicalDisturbanceForm {

  /** Zulu's walking timing, as `zulu()` gives it. */
  export interface IZulu {
    /** The default swing time, seconds. */
    swingTime: number;

    /** The controller's period, seconds. */
    controlDt: number;

    /** The shortest swing out of a fall, seconds. */
    minimumSwingTime: number;
  }


  /**
   * One closed form of a plan's capture point from a start time.
   *
   * `q + r e^(ω u)` or `a0 + a1 u + a2 u² + a3 u³`, with `u = t - start`.
   */
  export type IForm = IFormExp | IFormPoly;

  /** One planted foot of a disturbance span, as the span prepares it. */
  export type Foot =
    PhysicalBalanceTypes.IPrepareDisturbanceSpanFoot;


  /** A plan's capture point as consecutive closed forms. */
  export type IReference = readonly IForm[];


  /** The `kind: "exp"` variant of `IForm`: q + r e^(omega (t - start)). */
  export interface IFormExp {
    /** Discriminator of the divergent form about a constant pivot. */
    kind: "exp";

    /** When the form starts, local seconds. */
    start: number;

    /** The constant pivot. */
    q: PhysicalIcpPlannerTools.IFloor;

    /** The capture point's offset from the pivot at the start. */
    r: PhysicalIcpPlannerTools.IFloor;
  }


  /** A capture point and centre of mass at an instant. */
  export interface IState {
    /** The capture point. */
    xi: PhysicalIcpPlannerTools.IFloor;

    /** The centre of mass. */
    c: PhysicalIcpPlannerTools.IFloor;
  }


  /** One element of the result of `decompose`. */
  export interface IDecomposeResultItem {
    /** The error's part along or across the plan's motion. */
    b: PhysicalIcpPlannerTools.IFloor;

    /** The part's decay rate, omega times its gain, per second. */
    rate: number;

    /** Zulu's ICP gain for the part, parallel or orthogonal. */
    gain: number;
  }


  /** One closed-form piece of the response. */
  export interface IPiece {
    /** When it starts, local seconds. */
    start: number;

    /** When it ends, local seconds. */
    end: number;

    /** The walking state. */
    phase: PhysicalBalanceTypes.IPrepareDisturbanceSpanSample["phase"];

    /** Whether the pivot is held on the support. */
    saturated: boolean;

    /** The capture point's base form: the plan's, or the held pivot's. */
    form: IForm;

    /** The error's terms, b e^(-rate (t - start)). */
    errors: readonly IPieceError[];

    /** The centre of mass at the start. */
    c0: PhysicalIcpPlannerTools.IFloor;
  }


  /** One element of `errors` of `IPiece`: b e^(-rate (t - start)). */
  export interface IPieceError {
    /** The error term at the piece's start. */
    b: PhysicalIcpPlannerTools.IFloor;

    /** The term's decay rate, per second. */
    rate: number;
  }


  /** The `kind: "poly"` variant of `IForm`: a cubic in u = t - start. */
  export interface IFormPoly {
    /** Discriminator of the cubic form. */
    kind: "poly";

    /** When the form starts, local seconds. */
    start: number;

    /** The cubic's coefficients a0 to a3, constant term first. */
    a: readonly [PhysicalIcpPlannerTools.IFloor, PhysicalIcpPlannerTools.IFloor, PhysicalIcpPlannerTools.IFloor, PhysicalIcpPlannerTools.IFloor];
  }
}
