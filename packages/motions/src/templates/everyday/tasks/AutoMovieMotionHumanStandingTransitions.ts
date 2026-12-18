import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionParams,
  IAutoMovieMotionHumanLexiconPoseParams,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import { standingStepOver } from "../../../internal/standing-transitions/standingStepOver";
import { standingTransitionsBraceForImpact } from "../../../internal/standing-transitions/standingTransitionsBraceForImpact";
import { standingTransitionsKneelBriefly } from "../../../internal/standing-transitions/standingTransitionsKneelBriefly";
import { standingTransitionsKneelSit } from "../../../internal/standing-transitions/standingTransitionsKneelSit";
import { standingTransitionsSquatSit } from "../../../internal/standing-transitions/standingTransitionsSquatSit";
import { standingTransitionsTakeAKnee } from "../../../internal/standing-transitions/standingTransitionsTakeAKnee";

/** Standing transitions that change the performer's supports. */
export namespace AutoMovieMotionHumanStandingTransitions {
  /**
   * Lower onto the requested knee support and stay down for three seconds.
   *
   * @param context The performer, knee placement and optional kneeling style.
   * @returns The held row of {@link AutoMovieMotionHumanEveryday.kneel}.
   * @throws {Error} As the kneeling template refuses.
   * @mechanics delegated
   */
  export function takeAKnee(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconPoseParams["takeAKnee"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return standingTransitionsTakeAKnee(context);
  }

  /**
   * Kneel, hold for one second, then rise.
   *
   * @param context The performer, knee placement and optional kneeling style.
   * @returns The returning row of {@link AutoMovieMotionHumanEveryday.kneel}.
   * @throws {Error} As the kneeling template refuses.
   * @mechanics delegated
   */
  export function kneelBriefly(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconPoseParams["kneelBriefly"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return standingTransitionsKneelBriefly(context);
  }

  /**
   * Kneel on both knees, sit back on the heels and hold for three seconds.
   *
   * @param context The performer, leading knee and optional knee placement.
   * @returns The heels-seated row of {@link AutoMovieMotionHumanEveryday.kneel}.
   * @throws {Error} As the kneeling template refuses.
   * @mechanics delegated
   */
  export function kneelSit(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconPoseParams["kneelSit"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return standingTransitionsKneelSit(context);
  }

  /**
   * Sink into a full squat on raised heels, hold for three seconds and rise.
   *
   * @param context The standing entry, manner and optional balance.
   * @returns The deep row of {@link AutoMovieMotionHumanEveryday.crouch}.
   * @throws {Error} As the crouch template refuses.
   * @mechanics delegated
   */
  export function squatSit(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconPoseParams["squatSit"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return standingTransitionsSquatSit(context);
  }

  /**
   * Set a lowered, staggered stance with raised palms before an impact.
   *
   * @param context The performer, optional force source, balance and duration.
   * @returns The impact row of {@link AutoMovieMotionHumanEveryday.brace}.
   * @mechanics delegated
   */
  export function braceForImpact(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconPoseParams["braceForImpact"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return standingTransitionsBraceForImpact(context);
  }

  /**
   * Steps over a fixed kerb or hurdle and settles with both feet beyond it.
   *
   * Enter standing with both feet planted. Name an obstacle ahead of both
   * toes and within one leg length. Its affordances give the obstacle's near
   * edge, height and depth. The right foot leads by default. Both feet land
   * on the entry floor unless `onto` names a reachable, fixed surface level
   * and square to the heading.
   *
   * Events: `leadToeOff`, `leadContact`, `trailToeOff` and `trailContact`. The
   * cuts to `stand` and `walk` open at `trailContact`.
   *
   * @param context The performer, obstacle, optional lead, manner and landing surface.
   * @returns The prepared crossing, which ends standing.
   * @mechanics delegated
   */
  export function stepOver(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanActionParams["stepOver"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return standingStepOver(context);
  }
}
