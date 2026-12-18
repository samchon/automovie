import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLexiconWeaponMeleeParams,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanFencing } from "./AutoMovieMotionHumanFencing";

/** A prepared action, or the findings with any admitted motion. */
type Outcome = IAutoMovieResult<
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPrepared | null
>;

/**
 * Strokes of a club or a knife, each a row of
 * {@link AutoMovieMotionHumanFencing.cut} or
 * {@link AutoMovieMotionHumanFencing.thrust}.
 *
 * A club, a bat or a baton hits with its `strike` affordance. Without a `blade`
 * the bare hand mimes the stroke. Events are the cut's or the thrust's, `stroke`
 * where the weapon meets the target.
 */
export namespace AutoMovieMotionHumanMelee {
  /**
   * Swing a club or a bat level from the club hand's side.
   *
   * @param context The occurrence holding the club, with the `target`.
   */
  export function clubSwing(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconWeaponMeleeParams["clubSwing"]
    >,
  ): Outcome {
    return AutoMovieMotionHumanFencing.cut({
      ...context,
      params: {
        edge: "strike",
        ...context.params,
        from: "forehand",
        tip: "strike",
      },
    });
  }

  /**
   * Bring a club or a baton down from overhead.
   *
   * @param context The occurrence holding the club, with the `target`.
   */
  export function clubStrike(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconWeaponMeleeParams["clubStrike"]
    >,
  ): Outcome {
    return AutoMovieMotionHumanFencing.cut({
      ...context,
      params: {
        edge: "strike",
        ...context.params,
        from: "above",
        tip: "strike",
      },
    });
  }

  /**
   * Slash a knife across from the knife hand's side.
   *
   * @param context The occurrence holding the knife, with the `target`.
   */
  export function knifeSlash(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconWeaponMeleeParams["knifeSlash"]
    >,
  ): Outcome {
    return AutoMovieMotionHumanFencing.cut({
      ...context,
      params: { ...context.params, from: "forehand" },
    });
  }

  /**
   * Slash a knife back across from the off side.
   *
   * @param context The occurrence holding the knife, with the `target`.
   */
  export function knifeBackslash(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconWeaponMeleeParams["knifeBackslash"]
    >,
  ): Outcome {
    return AutoMovieMotionHumanFencing.cut({
      ...context,
      params: { ...context.params, from: "backhand" },
    });
  }

  /**
   * Drive a knife forward, the point first.
   *
   * @param context The occurrence holding the knife, with the `target`.
   */
  export function knifeStab(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconWeaponMeleeParams["knifeStab"]
    >,
  ): Outcome {
    return AutoMovieMotionHumanFencing.thrust(context);
  }

  /**
   * Drive a knife held point down onto the target from overhead.
   *
   * Take the knife by its `reverseGrip` first, so that the point runs below the
   * fist.
   *
   * @param context The occurrence holding the knife, with the `target`.
   */
  export function stabOverhand(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconWeaponMeleeParams["stabOverhand"]
    >,
  ): Outcome {
    return AutoMovieMotionHumanFencing.cut({
      ...context,
      params: { edge: "point", tip: "point", ...context.params, from: "above" },
    });
  }
}
