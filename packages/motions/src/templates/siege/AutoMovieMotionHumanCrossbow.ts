import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionTarget,
  IAutoMovieResult,
} from "@automovie/interface";

import { crossbowAim } from "../../internal/siege/crossbowAim";
import { crossbowLoadBolt } from "../../internal/siege/crossbowLoadBolt";
import { crossbowShoot } from "../../internal/siege/crossbowShoot";
import { crossbowSpanCranequin } from "../../internal/siege/crossbowSpanCranequin";
import { crossbowSpanStirrup } from "../../internal/siege/crossbowSpanStirrup";

/**
 * Crossbowman action templates using `AutoMovieArchetypeStageStockBowProp`
 * (`createStageStockBowProp`) and `AutoMovieArchetypeStageShaftToken`
 * (`kind: "bolt"`): stirrup spanning, cranequin winding, loading a bolt,
 * aiming and shooting.
 */
export namespace AutoMovieMotionHumanCrossbow {
  /** Supported carriages when presenting a crossbow. */
  export type Carriage = "aim" | "ready";

  /** Inputs for spanning a crossbow with a foot planted in its stirrup. */
  export interface ISpanStirrup {
    /** Subject id of the staged crossbow (`stirrup` and `string` affordances). */
    crossbow: string;

    /** Hand pulling the bowstring; `"right"` when absent. */
    hand?: AutoMovieHumanSide;

    /** Foot planted in the stirrup; opposite of `hand` when absent. */
    foot?: AutoMovieHumanSide;

    /**
     * Positive string travel in metres; defaults to 5.5 in (0.1397 m,
     * Payne-Gallwey 1903, p. 134).
     *
     * @exclusiveMinimum 0
     */
    travel?: number;

    /**
     * Forward trunk lean in degrees while drawing, in [0, 45]; 18 when absent
     * (provisional).
     *
     * @minimum 0
     * @maximum 45
     */
    lean?: number;

    /**
     * Positive draw stroke duration in seconds; 0.9 when absent (provisional).
     *
     * @exclusiveMinimum 0
     */
    draw?: number;
  }

  /** Inputs for spanning a crossbow by turning its cranequin crank. */
  export interface ISpanCranequin {
    /** Subject id of the staged crossbow (`crank` and optional `foreEnd`). */
    crossbow: string;

    /** Hand turning the cranequin crank; `"right"` when absent. */
    hand?: AutoMovieHumanSide;

    /**
     * Positive crank turn angle in degrees, up to 30 full turns (10800 deg,
     * Payne-Gallwey 1903, p. 134); 360 (one full crank revolution) when absent.
     *
     * @exclusiveMinimum 0
     * @maximum 10800
     */
    angle?: number;

    /**
     * Positive cranking duration in seconds; scaled at 0.7 s/turn when absent
     * (provisional).
     *
     * @exclusiveMinimum 0
     */
    wind?: number;

    /**
     * Whether the opposite hand grips `foreEnd` to steady an unheld crossbow
     * while cranking; false when absent.
     */
    steady?: boolean;
  }

  /** Inputs for seating a held bolt onto the crossbow's `nock` socket. */
  export interface ILoadBolt {
    /** Subject id of the crossbow (`nock` affordance). */
    crossbow: string;

    /** Subject id of the held bolt (`nock` affordance). */
    bolt: string;

    /** Holding hand; the performer's dominant hand when absent. */
    hand?: AutoMovieHumanSide;
  }

  /** Inputs for bringing a held crossbow onto the line of aim or ready. */
  export interface IAim {
    /** Subject id of the held crossbow (`grip`, `butt`, `rail` affordances). */
    crossbow: string;

    /** Shooting hand holding `grip`; `"right"` when absent. */
    hand?: AutoMovieHumanSide;

    /** Aimed target; a point 10 m ahead on the heading when absent. */
    target?: IAutoMovieMotionTarget;

    /** Presented carriage; `"aim"` when absent. */
    carriage?: Carriage;

    /**
     * Seconds held once presented, at least 0; 1.0 when absent (provisional).
     *
     * @minimum 0
     */
    hold?: number;
  }

  /** Inputs for loosing a shot from a held crossbow. */
  export interface IShoot {
    /** Subject id of the held crossbow (`grip`, `butt`, `rail` affordances). */
    crossbow: string;

    /** Shooting hand holding `grip`; `"right"` when absent. */
    hand?: AutoMovieHumanSide;

    /** Aimed target; a point 10 m ahead on the heading when absent. */
    target?: IAutoMovieMotionTarget;

    /** Optional subject id of the bolt loosed along its `nock` to `tip` axis. */
    bolt?: string;

    /**
     * Bolt launch speed in metres per second when `bolt` is supplied, at least
     * 0; 45 m/s when absent (provisional).
     *
     * @minimum 0
     */
    speed?: number;
  }

  /**
   * Span a crossbow by bracing a foot in its `stirrup` and drawing the `string`
   * slider back to the nut catch.
   *
   * Plants the spanning foot on `stirrup` (`AutoMovieMotionHumanFoot.plant`),
   * drives the `string` slider (`AutoMovieMotionHumanGrip.drive`) over its
   * 5.5 in draw (Payne-Gallwey 1903, p. 134), and optionally leans forward over
   * the stock (`AutoMovieMotionHumanTrunk.lean`).
   *
   * Events: `draw`, `spanned` (decisive), and the drive's `drive`/`driven`.
   *
   * @param context Standing entry with the crossbow staged within foot and arm reach.
   * @returns The prepared stirrup-spanning plan or typed findings.
   * @mechanics delegated
   */
  export function spanStirrup(
    context: IAutoMovieMotionHumanActionContext<ISpanStirrup>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return crossbowSpanStirrup(context);
  }

  /**
   * Span a crossbow by winding its cranequin `crank` handle.
   *
   * Drives the `crank` articulation (`AutoMovieMotionHumanGrip.drive`), which
   * advances the coupled `string` slider and bow limbs (Payne-Gallwey 1903,
   * p. 134). Retains custody if the opposite hand already holds the crossbow,
   * or grips `foreEnd` when `steady` is true.
   *
   * Events: `wind`, `spanned` (decisive), and the drive's `drive`/`driven`.
   *
   * @param context Standing entry with the crossbow crank within arm reach.
   * @returns The prepared cranequin-spanning plan or typed findings.
   * @mechanics delegated
   */
  export function spanCranequin(
    context: IAutoMovieMotionHumanActionContext<ISpanCranequin>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return crossbowSpanCranequin(context);
  }

  /**
   * Load a held bolt onto the crossbow's `nock` socket, a row of
   * `AutoMovieMotionHumanHandling.putDown` (`onto: { prop: crossbow, point: "nock", via: "nock" }`).
   *
   * Events: the put-down's (`placed` decisive, `release`).
   *
   * @param context Entry with the bolt held in hand and the crossbow's `nock` reachable.
   * @returns The prepared bolt-loading placement or typed findings.
   * @mechanics delegated
   */
  export function loadBolt(
    context: IAutoMovieMotionHumanActionContext<ILoadBolt>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return crossbowLoadBolt(context);
  }

  /**
   * Present a held crossbow to the line of aim or ready carriage and hold it.
   *
   * Lays the stock's `butt` to `rail` line through the shooting eye's aimed
   * frame at `aimed` (0.7 s, provisional) while retaining shooting-hand custody
   * on `grip`.
   *
   * Events: `aimed` (decisive).
   *
   * @param context Standing entry with the crossbow held by `hand`.
   * @returns The prepared aim plan or typed findings.
   * @mechanics delegated
   */
  export function aim(
    context: IAutoMovieMotionHumanActionContext<IAim>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return crossbowAim(context);
  }

  /**
   * Shoot one bolt from a held crossbow: break on the line of aim at `break`
   * (0.12 s, provisional), absorb recoil at `risen` (0.20 s) and recover by
   * `end` (0.45 s), optionally loosing `bolt` along its `nock` to `tip` line
   * via `AutoMovieMotionHumanCustody.loose`.
   *
   * Events: `break` (decisive), `risen`.
   *
   * @param context Standing entry with the crossbow held by `hand`.
   * @returns The prepared shot plan or typed findings.
   * @mechanics delegated
   */
  export function shoot(
    context: IAutoMovieMotionHumanActionContext<IShoot>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return crossbowShoot(context);
  }
}
