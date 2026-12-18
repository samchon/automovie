import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanClinch,
  IAutoMovieMotionHumanGrapple,
  IAutoMovieMotionHumanLexiconStageFightParams,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import { playClinch } from "../../../internal/clinch/playClinch";
import { playStageGrapple } from "../../../internal/staged-motion/partner-sequences/playStageGrapple";
import { AutoMovieMotionHumanTouch } from "../touch/AutoMovieMotionHumanTouch";

/**
 * Grappling action templates: a clinch grip taken on a partner and held, and the
 * stage fight's grabs, chokes and holds.
 */
export namespace AutoMovieMotionHumanGrappling {
  /**
   * Play an actor's posture cue in a paired stage scene.
   *
   * Cast both roles with `AutoMovieMotionHumanSocial.grappling()`, each on their
   * own marks. Each actor turns, dips or settles on their own support, and the cue
   * carries no load. With `contact`, both first bring an open palm to one mark and
   * go back.
   *
   * `seoiNage` pairs a chest turn with a settle on the back, and `singleLeg` a
   * shallow dip with a settle on the chosen side. A denied beat is answered
   * standing. Author `blocking` for every other beat.
   *
   * Events: `contact` and `contactRelease` with a palm cue, then `accent`
   * (decisive) and `settled`.
   *
   * @param context The occurrence, with its role, its partner and the scene.
   * @returns The prepared posture cue.
   */
  export function grapple(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGrapple.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return playStageGrapple(context);
  }

  /**
   * Take a clinch grip on a partner within reach, hold it and let go: the
   * two-handed neck tie of Muay Thai (`plum`), judo's collar and sleeve grip
   * (`collarSleeve`), or a headlock from behind (`headlock`).
   *
   * Both hands follow the partner while they hold. With `under` the hips come
   * under the partner over planted feet, a throw's entry (tsukuri).
   *
   * Events: each hand's `grip` and `release`, `ready` (both hands closed,
   * decisive) and `relax` (they let go).
   *
   * @param context The occurrence, with the partner, the grip and the hold.
   * @returns The prepared clinch.
   */
  export function clinch(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanClinch.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return playClinch(context);
  }

  /**
   * Hold a partner's head in a headlock from behind: one arm round the neck, its
   * forearm across the throat, and the other palm on the back of the head.
   *
   * Stand the performer at the partner's back first.
   *
   * Events: the clinch's.
   *
   * @param context The occurrence, with the partner.
   * @returns The prepared headlock.
   */
  export function headlock(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconStageFightParams["headlock"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return playClinch({
      ...context,
      params: { ...context.params, grip: "headlock" },
    });
  }

  /**
   * Restrain a partner in a clinch for three seconds (provisional).
   *
   * Events: the clinch's.
   *
   * @param context The occurrence, with the partner and the clinch's options.
   * @returns The prepared restraint.
   */
  export function restrain(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconStageFightParams["restrain"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return playClinch({ ...context, params: { ...context.params, hold: 3 } });
  }

  /**
   * Grab a partner's collar, arm or clothing with one hand, hold it and let go.
   *
   * The partner's `grabbed` follows it from `ready`.
   *
   * Events: the touch's `ready` (the hand closed, decisive), `strokeEnd` and
   * `relax`.
   *
   * @param context The occurrence, with the grabbed region as `target`.
   * @returns The prepared grab.
   */
  export function grab(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconStageFightParams["grab"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return AutoMovieMotionHumanTouch.touch({
      ...context,
      params: {
        ...context.params,
        effector: "palm",
        kind: "squeeze",
        count: 1,
      },
    });
  }

  /**
   * Pull a partner's hair: the fingers close on the crown, a temple or the nape,
   * hold it and let go.
   *
   * Stand the performer as close as for a slap first. The partner's `grabbed`
   * follows it from `ready`.
   *
   * Events: as `grab`.
   *
   * @param context The occurrence, with the gripped region as `target`.
   * @returns The prepared hair pull.
   */
  export function hairPull(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconStageFightParams["hairPull"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return AutoMovieMotionHumanTouch.touch({
      ...context,
      params: {
        ...context.params,
        effector: "fingertips",
        kind: "squeeze",
        count: 1,
      },
    });
  }
}
