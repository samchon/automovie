import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlinch,
  IAutoMovieMotionHumanGive,
  IAutoMovieMotionHumanKnockdown,
  IAutoMovieMotionHumanLexiconStageFightParams,
  IAutoMovieMotionHumanPerturb,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanStagger,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { balanceRecovery as declareBalanceRecovery } from "../../../internal/human-reaction/balance/balanceRecovery";
import { knockdown as declareKnockdown } from "../../../internal/human-reaction/balance/knockdown";
import { perturb as declarePerturb } from "../../../internal/human-reaction/balance/perturb";
import { stagger as declareStagger } from "../../../internal/human-reaction/balance/stagger";
import { flinch as declareFlinch } from "../../../internal/human-reaction/contact-response/flinch";
import { give as declareGive } from "../../../internal/human-reaction/contact-response/give";
import { slipOnIce as declareSlipOnIce } from "../../../internal/human-reaction/environment/slipOnIce";
import { AutoMovieMotionHumanStrike } from "../../activity/striking/AutoMovieMotionHumanStrike";
import { AutoMovieMotionHumanEveryday } from "../../everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanFloor } from "../../locomotion/floor/AutoMovieMotionHumanFloor";

/**
 * Reactions of a body that is struck, pushed, grabbed or threatened.
 *
 * - `flinch` and `startle` shrink from a threat, `give` yields at a contact.
 * - `stagger`, `perturb` and `balanceRecovery` answer a push on the feet, and
 *   `slipOnIce` a lost foothold.
 * - `knockdown` takes the body to the floor.
 * - `duck`, `dodge` and `diveForCover` get out of the way.
 *
 * Reactions on the feet keep the arms and the grips the performer entered with.
 * Sync a reaction's start to the contact it answers. To counter without waiting
 * for the recovery, cut from its decisive event.
 */
export namespace AutoMovieMotionHumanReaction {
  /** A startle's inputs: the threat; the startle is always at full size. */
  export type IStartle = Omit<IAutoMovieMotionHumanFlinch.IParams, "intensity">;

  /** A standing performer reacting to an authored loss of balance. */
  export interface IBalanceRecovery {
    /** The disturbance in world newton-seconds. */
    impulse: IAutoMovieVector3;

    /** Seconds on the entry footing before the disturbance. */
    wait: number;

    /** Seconds after the disturbance for any capture steps and the hold. */
    recover: number;
  }

  /** One released heel followed by a supported recovery on level ground. */
  export interface IIceSlip {
    /** The heel that slides forward. The other foot keeps its ground plant. */
    side: AutoMovieHumanSide;
    /** Heel travel along the entered heading, in metres. */
    travel: number;
    /** Seconds from loss of traction to the heel's new plant. */
    slip: number;
    /** Seconds to return upright over the two new plants. */
    recover: number;
    /**
     * Peak backward lean, in positive degrees.
     *
     * @exclusiveMinimum 0
     */
    lean: number;
  }

  /**
   * Lose traction at one heel on level ground and recover over both feet.
   *
   * The heel bears while it slides forward and the trunk leans back until the
   * heel is planted again. The other foot stays planted.
   *
   * Events: `slipped` (decisive), `caught` and `recovered`.
   *
   * @param context The entered standing performer and the slip's staging.
   * @returns The prepared slip, or findings for the entry, the travel or the
   *   leg's reach.
   * @mechanics delegated
   */
  export function slipOnIce(
    context: IAutoMovieMotionHumanActionContext<IIceSlip>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return declareSlipOnIce(context);
  }

  /**
   * Regain balance on the feet after a bump or a sudden movement underfoot.
   *
   * The body sways over its footing or steps, as the impulse needs. The authored
   * seconds stay as given.
   *
   * Events: `disturbed` (decisive) and each recovery step's landing.
   *
   * @param context The performer, the impulse and the two staging intervals.
   * @returns The prepared response, or findings for the entry or the impulse.
   * @mechanics delegated
   */
  export function balanceRecovery(
    context: IAutoMovieMotionHumanActionContext<IBalanceRecovery>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return declareBalanceRecovery(context);
  }

  /**
   * Flinch from a threat and come back.
   *
   * The trunk leans and the hips shift away from the `target` (straight back
   * when absent), the neck ducks, and each free hand closes into a fist before
   * the face. A hand that holds a prop keeps its grip. The rise takes the
   * startle's 0.2 s (Brown et al. 1991), which no manner stretches.
   *
   * Events: `strokeStart`, `stroke` at the peak (decisive) and `relax`.
   *
   * @param context The occurrence, with the threat, the `intensity` (the
   *   manner's, or 1, when absent) and the manner.
   * @returns The prepared flinch.
   * @mechanics delegated
   */
  export function flinch(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFlinch.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return declareFlinch(context);
  }

  /**
   * Go down backward as the legs give way: onto the seat, then the back.
   *
   * The body buckles rather than dives (the stepping failures of Maki and
   * McIlroy 1997). The way down keeps its physical time at every manner. The
   * body then lies for `hold` seconds, 1 when absent.
   *
   * Events: `seated` (also `stroke`, decisive) and `down` (also `relax`).
   *
   * @param context The occurrence, with the `hold` and the manner.
   * @returns The prepared fall, or findings for the floor it lands on.
   * @mechanics delegated
   */
  export function knockdown(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKnockdown.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return declareKnockdown(context);
  }

  /**
   * Answer the forces on the body as it enters, or the acceleration of the
   * support it stands on.
   *
   * The body sways, steps or falls, as the forces decide or as `outcome` asks.
   * `resist`, `yield` and `thrown` answer a partner's grip.
   *
   * @param context The occurrence, with its forces, the outcome and the manner.
   * @returns The prepared answer. An outcome that the forces cannot produce
   *   reports the range that could.
   * @mechanics delegated
   */
  export function perturb(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPerturb.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return declarePerturb(context);
  }

  /**
   * Catch a push with recovery steps.
   *
   * The body leaves its stance at `speed`, away from `target` (a place ahead
   * when absent), takes the fewest steps that catch it and comes upright. The
   * manner's tempo scales only the righting after the first landing.
   *
   * Events: `tipped` in the first swing, and `caught` (also `stroke` and
   * `relax`, decisive) at its landing.
   *
   * @param context The occurrence, with the push's source, its speed and the
   *   manner.
   * @returns The prepared recovery. A push no steps catch reports the fastest
   *   one they would.
   * @mechanics delegated
   */
  export function stagger(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStagger.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return declareStagger(context);
  }

  /**
   * Be shoved by the hand at `target` and step out of it.
   *
   * It is a `stagger` at 0.8 m/s (provisional, missing: a measured stage
   * shove's push speed).
   *
   * @param context The occurrence, with the shoving hand as `target`.
   * @returns The prepared recovery.
   * @mechanics delegated
   */
  export function shoved(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconStageFightParams["shoved"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return declareStagger({
      ...context,
      params: { ...context.params, speed: 0.8 },
    });
  }

  /**
   * Give way at a contact with the feet kept, and come back.
   *
   * The head turns and tilts, or the trunk leans and shifts, away from the
   * contact (a slap, a push) or toward it (a pull). `intensity` scales the size
   * and not the time.
   *
   * Events: `strokeStart` (decisive), `stroke` at the peak and `relax`.
   *
   * @param context The occurrence, with the contact's source, the part, the way
   *   and the intensity.
   * @returns The prepared give.
   * @mechanics delegated
   */
  export function give(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGive.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return declareGive(context);
  }

  /**
   * Sell a slap: `give` with the head, away from the striking hand.
   *
   * @param context The occurrence, with the striking hand as `target`.
   * @returns The prepared reaction.
   * @mechanics delegated
   */
  export function slapped(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconStageFightParams["slapped"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return declareGive({
      ...context,
      params: { ...context.params, part: "head", way: "away" },
    });
  }

  /**
   * Be grabbed: `give` with the trunk, toward the grabbing hand.
   *
   * @param context The occurrence, with the grabbing hand as `target`.
   * @returns The prepared reaction.
   * @mechanics delegated
   */
  export function grabbed(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconStageFightParams["grabbed"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return declareGive({
      ...context,
      params: { ...context.params, part: "trunk", way: "toward" },
    });
  }

  /**
   * Lean out of a threat's line with the feet kept: `give` with the trunk, away.
   *
   * @param context The occurrence, with the threat as `target`.
   * @returns The prepared lean.
   * @mechanics delegated
   */
  export function leanBack(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconStageFightParams["leanBack"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return declareGive({
      ...context,
      params: { ...context.params, part: "trunk", way: "away" },
    });
  }

  /**
   * Startle at a threat: `flinch` at the reflex's own size, which no manner
   * shrinks (Brown et al. 1991).
   *
   * @param context The occurrence, with the threat as `target`.
   * @returns The prepared startle.
   * @mechanics delegated
   */
  export function startle(
    context: IAutoMovieMotionHumanActionContext<IStartle>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return declareFlinch({
      ...context,
      params: { ...context.params, intensity: 1 },
    });
  }

  /**
   * Duck under a threat: a partial crouch held 0.3 s (provisional).
   *
   * Events: the crouch's `descend`, `lowest` and `ascend`.
   *
   * @param context The occurrence, with the crouch's heels, balance and manner.
   * @returns The prepared duck.
   * @mechanics delegated
   */
  export function duck(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconStageFightParams["duck"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return AutoMovieMotionHumanEveryday.crouch({
      ...context,
      params: { ...context.params, depth: "partial", hold: 0.3 },
    });
  }

  /**
   * Dive for cover onto the floor, face down, and stay three seconds
   * (provisional).
   *
   * Events: those of `AutoMovieMotionHumanFloor.lieDown` to `prone`.
   *
   * @param context The occurrence, with the lie-down's position and manner.
   * @returns The prepared dive.
   * @mechanics delegated
   */
  export function diveForCover(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconStageFightParams["diveForCover"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return AutoMovieMotionHumanFloor.lieDown({
      ...context,
      params: { ...context.params, kind: "prone", hold: 3 },
    });
  }

  /**
   * Dodge out of a threat's line: one guard step to the right.
   *
   * Events: those of `AutoMovieMotionHumanStrike.step`.
   *
   * @param context The occurrence, with the step's length, turn and guard.
   * @returns The prepared step.
   * @mechanics delegated
   */
  export function dodge(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconStageFightParams["dodge"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return AutoMovieMotionHumanStrike.step({
      ...context,
      params: { ...context.params, direction: "right", steps: 1 },
    });
  }
}
