import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhasesEntered,
  IAutoMovieMotionHumanSideRule,
} from "@automovie/interface";

import { declareGuardHold } from "../../../../internal/guard-pose/declareGuardHold";
import { declareGuardStance } from "../../../../internal/guard-pose/declareGuardStance";

/**
 * Declares a fighter's guard: the stance, the gloves at the guard and the
 * timing of a blow thrown from it.
 *
 * Each function returns data to bind on a composition. Every place is stated in
 * the performer's own measures, so it fits any stature.
 */
export namespace AutoMovieMotionHumanGuard {
  /**
   * Take the fighting stance and hold it.
   *
   * The rear foot steps to its place, then the lead foot. The knees soften, the
   * body turns with the lead shoulder forward, the chin tucks and the eyes stay
   * on the line. A foot already in place keeps its plant. Add the gloves with
   * `hold`.
   *
   * @param props The instants, the lead and what the stance faces.
   * @returns The feet, the head and the trunk, in order.
   */
  export function take<Instant extends string>(
    props: IAutoMovieMotionHumanGuard.ITake<Instant>,
  ): readonly IAutoMovieMotionHumanOperand<Instant>[] {
    return declareGuardStance(props);
  }

  /**
   * Hold both gloves, or one, at the guard.
   *
   * Use it for the hand that does not strike and for footwork. A striking hand
   * leaves the guard with `AutoMovieMotionHumanWeapon.strike`.
   *
   * @param props The instants, the lead, the style and the hand.
   */
  export function hold<Instant extends string>(
    props: IAutoMovieMotionHumanGuard.IHold<Instant>,
  ): IAutoMovieMotionHumanOperand<Instant> {
    return declareGuardHold(props);
  }

  /**
   * Name a side by the stance the performer is entered in.
   *
   * @param foot The foot that stands farther along the heading, or the other.
   */
  export function stance(
    foot: IAutoMovieMotionHumanSideRule.IStance["foot"],
  ): IAutoMovieMotionHumanSideRule.IStance {
    return { type: "stance", foot };
  }

  /**
   * Place a virtual opponent for a blow thrown at nobody. Strike it with the
   * outcome `extend`.
   *
   * @param at Its height line and range; the middle line at the blow's own range
   *   when absent.
   */
  export function opponent(
    at: IAutoMovieMotionHumanGuard.IOpponent = {},
  ): IAutoMovieMotionFrameTarget {
    return {
      type: "surfacePatch",
      of: { kind: "none", ...at },
      placement: { type: "offset", up: 0, out: 0 },
    };
  }

  /**
   * Time a blow from its launch to its contact. In a combination the contact
   * follows the one before it by the interval of the hands used.
   *
   * @param props The family, the hand, the lone delivery and the intervals.
   */
  export function delivery(
    props: IAutoMovieMotionHumanGuard.IDelivery,
  ): IAutoMovieMotionHumanPhasesEntered {
    return {
      type: "entered",
      family: props.family,
      event: props.contact,
      interval: {
        limb: "hand",
        side: props.side,
        same: { type: "range", range: props.intervals.same },
        alternating: { type: "range", range: props.intervals.alternating },
      },
      ...(props.share === undefined ? {} : { share: props.share }),
      least: props.least,
      otherwise: { type: "range", range: props.lone },
    };
  }
}
