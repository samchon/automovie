import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlinch,
  IAutoMovieMotionHumanKnockdown,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieVector3,
} from "@automovie/interface";

import { flinch as flinchImplementation } from "../internal/human-reaction/contact-response/flinch";
import {
  balanceRecovery as balanceRecoveryImplementation,
  knockdown as knockdownImplementation,
} from "../internal/human-reaction/reactionTemplates";

/**
 * The reaction templates: what a body does when struck, pushed or brought
 * down. Each returns its prepared motion.
 */
export namespace AutoMovieMotionHumanReaction {
  /** A standing performer reacting to an authored loss of balance. */
  export interface IBalanceRecovery {
    /** The disturbance in world newton-seconds. */
    impulse: IAutoMovieVector3;

    /** Seconds on the entry footing before the disturbance. */
    wait: number;

    /** Seconds after the disturbance for any capture steps and the hold. */
    recover: number;
  }

  /**
   * Regain balance on the feet after a bump or sudden movement underfoot.
   *
   * Enter standing on both feet. The base holds through `disturbed`.
   * The capture command keeps the original footing for an absorbed impulse,
   * or publishes `capture1` and subsequent plants for the recovery steps.
   * The authored wait and recovery remain fixed under manner.
   *
   * @param context The performer, impulse and the two staging intervals.
   * @returns The standing response, decisive when the disturbance arrives.
   * @throws {AutoMovieMotionHumanRefusal} On an unsupported entry, invalid
   *   timing, or an impulse beyond the feet's admitted capture range.
   * @see AutoMovieMotionHumanStep.capture
   * @mechanics delegated
   */
  export function balanceRecovery(
    context: IAutoMovieMotionHumanActionContext<IBalanceRecovery>,
  ): IAutoMovieMotionHumanPrepared {
    return balanceRecoveryImplementation(context);
  }

  /**
   * Flinch from a threat: a reflex rise to the startle's peak and the return.
   *
   * The trunk tilts and the hips carry away from the `target` (straight back
   * when absent), the neck ducks, and both fists close with the palms before
   * the face; every part is back by the end. The rise is the startle's 0.2 s
   * to its peak (Brown et al. 1991), which the manner never stretches; the
   * return takes 0.4 s, and the tilt (11.25° at full intensity), the hips'
   * travel (0.018 of the stature) and the neck's duck (a quarter of its
   * flexion) scale with `intensity` (provisional, missing: a measured startle
   * posture and its recovery).
   *
   * Events: `strokeStart` at the start, and `stroke`, the decisive peak, where
   * `relax` opens the return.
   *
   * @param context The occurrence, with the threat `target`, the `intensity`
   *   (the manner's, or 1, when absent) and the `manner`.
   * @returns The prepared motion.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `intensity`) for
   *   an intensity outside (0, 1]; give a share above 0 and at most 1.
   * @mechanics delegated
   */
  export function flinch(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFlinch.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    return flinchImplementation(context);
  }

  /**
   * Go down backward when the legs give way: sit onto the floor, fall back to
   * lie supine, and stay down.
   *
   * The collapse is a buckle, not a dive: the knees and hips fold while the
   * pelvis goes back and down behind the feet (as in the stepping-response
   * failures of Maki and McIlroy 1997, where a push too large for one step ends
   * in a fall). The seat meets the floor about 0.45 s after the blow and the
   * back about 0.65 s later, physical times the manner never stretches, each
   * scattered per fall (provisional, missing: a measured knockdown seat-contact
   * time and a measured time from a seated landing to lying). The way down is
   * `AutoMovieMotionHumanBase.lieDown` through `sit` to `supine`, so the next
   * action rises from the floor; the body then lies `hold` seconds (1 when
   * absent).
   *
   * Events: `seated` (also `stroke`), the decisive instant, and `down` (also
   * `relax`).
   *
   * @param context The occurrence, with the `hold`.
   * @returns The prepared motion.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `hold`) for a
   *   negative hold; give 0 or more.
   * @mechanics delegated
   */
  export function knockdown(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKnockdown.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    return knockdownImplementation(context);
  }
}
