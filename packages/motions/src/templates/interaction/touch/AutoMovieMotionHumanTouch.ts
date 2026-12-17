import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHighFive,
  IAutoMovieMotionHumanKiss,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanTouch,
  IAutoMovieResult,
} from "@automovie/interface";

import { HUMAN_TOUCH_EMBLEM_BLOWN_KISS } from "../../../internal/hand-object-interaction/touch-presets/HUMAN_TOUCH_EMBLEM_BLOWN_KISS";
import { HUMAN_TOUCH_EMBLEM_BLOWN_KISS_SEND } from "../../../internal/hand-object-interaction/touch-presets/HUMAN_TOUCH_EMBLEM_BLOWN_KISS_SEND";
import { HUMAN_TOUCH_EMBLEM_HAND_ON_HEART } from "../../../internal/hand-object-interaction/touch-presets/HUMAN_TOUCH_EMBLEM_HAND_ON_HEART";
import { playKiss } from "../../../internal/kiss/playKiss";
import { playHighFive } from "../../../internal/partner-contact/playHighFive";
import { playTouch } from "../../../internal/touch-contact/playTouch";

/**
 * Touches of a partner, a prop or the performer's own body.
 *
 * Each plays over the body it is entered with, so a stance, a seat, a carried
 * prop and an untouched arm stay as they are. Start the next action from
 * `relax`, or from `rebound` after a {@link highFive}, to leave before the arm
 * is back at rest.
 */
export namespace AutoMovieMotionHumanTouch {
  /**
   * Touch a place with one hand or both: reach it, repeat the kind's stroke,
   * stay and go back.
   *
   * Events: `ready` as the hand arrives, `strokeEnd` after the last repetition
   * and `relax` as it leaves.
   *
   * @param context The occurrence, the place and the kind of touch.
   * @param repetition Seconds of one repetition; the kind's own when absent.
   * @returns The prepared touch.
   * @mechanics delegated
   */
  export function touch(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTouch.IParams>,
    repetition?: number,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return playTouch(context, repetition);
  }

  /**
   * Bring the lips to a partner's region, or take one part of a hand kiss.
   *
   * Events: `ready` as the lips arrive and `relax` as they leave.
   *
   * @param context The occurrence, the partner, the region and the hold.
   * @returns The prepared approach, contact and parting.
   * @mechanics delegated
   */
  export function kiss(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKiss.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return playKiss(context);
  }

  /**
   * Meet a partner's hand, fist or glass at one shared instant, then part.
   *
   * Both partners perform it. A striking hand arrives and leaves straight along
   * the contact's normal, so that the hands never pass through each other. In a
   * low five the earlier subject holds the palm up and the other strikes it.
   *
   * Events: `meet` at the contact, shared by both, and `rebound` as they part.
   *
   * @param context The occurrence, the partner, the variant and the hand.
   * @returns The prepared meeting.
   * @mechanics delegated
   */
  export function highFive(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHighFive.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return playHighFive(context);
  }

  /**
   * Lay the right palm on the left chest and hold it, a row of {@link touch}.
   *
   * @param context The occurrence with the touch's remaining parameters.
   * @returns The prepared reach, hold and return.
   * @mechanics delegated
   */
  export function handOnHeart(
    context: IAutoMovieMotionHumanActionContext<
      Omit<
        IAutoMovieMotionHumanTouch.IParams,
        keyof IAutoMovieMotionHumanTouch.ITouchTargetEffectorKindHandPreset
      >
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return playTouch({
      ...context,
      params: { ...context.params, ...HUMAN_TOUCH_EMBLEM_HAND_ON_HEART },
    });
  }

  /**
   * Tap the right fingertips once on the lips, the first half of a blown kiss
   * and a row of {@link touch}. {@link blownKissSend} follows it.
   *
   * @param context The occurrence with the touch's remaining parameters.
   * @returns The prepared reach, tap and return.
   * @mechanics delegated
   */
  export function blownKiss(
    context: IAutoMovieMotionHumanActionContext<
      Omit<
        IAutoMovieMotionHumanTouch.IParams,
        "target" | "effector" | "kind" | "hand" | "count" | "hold" | "tangent"
      >
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return playTouch({
      ...context,
      params: { ...context.params, ...HUMAN_TOUCH_EMBLEM_BLOWN_KISS },
    });
  }

  /**
   * Sweep the open hand forward from the lips, palm up, the second half of a
   * blown kiss and a row of {@link touch}.
   *
   * The hand stops at the shoulder's height, 0.818 of the stature, a forearm and
   * a hand ahead, 0.146 and 0.108 of it (Drillis and Contini's segment
   * proportions, as Winter tabulates them).
   *
   * @param context The occurrence with the touch's remaining parameters.
   * @returns The prepared sweep, hold and return.
   * @mechanics delegated
   */
  export function blownKissSend(
    context: IAutoMovieMotionHumanActionContext<
      Omit<
        IAutoMovieMotionHumanTouch.IParams,
        keyof IAutoMovieMotionHumanTouch.ITouchTargetEffectorKindHoldPreset
      >
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return playTouch({
      ...context,
      params: { ...context.params, ...HUMAN_TOUCH_EMBLEM_BLOWN_KISS_SEND },
    });
  }
}
