import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLexiconStageFightParams,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanStageProp,
  IAutoMovieResult,
} from "@automovie/interface";

import { playPropCue } from "../../../internal/striking-actions/playPropCue";
import { playStageProp } from "../../../internal/striking-actions/playStageProp";
import { HUMAN_STAGE_TOUCH } from "../../../internal/touch-contact/HUMAN_STAGE_TOUCH";
import { AutoMovieMotionHumanDominance } from "../../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import { AutoMovieMotionHumanTouch } from "../../interaction/touch/AutoMovieMotionHumanTouch";
import { AutoMovieMotionHumanStrike } from "./AutoMovieMotionHumanStrike";

/** A prepared action, or the findings with any admitted motion. */
type Outcome = IAutoMovieResult<
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPrepared | null
>;

/**
 * Stage-fight beats: open-hand strikes, strikes that stop short, and the shows
 * of a held prop.
 *
 * The open-hand strikes are rows of {@link AutoMovieMotionHumanTouch.touch} with
 * the named hand, or the dominant one. Sync the partner's
 * `AutoMovieMotionHumanReaction` to the strike's `ready` or `impact`.
 */
export namespace AutoMovieMotionHumanStageFight {
  /**
   * Show a held prop through an authored beat, such as a figure of eight or a
   * shield's block.
   *
   * Events: `strokeStart`, `stroke` at the accent and `strokeEnd`.
   *
   * @param context The occurrence holding the `prop`, with the `beat`, the point
   *   `at` in world metres for its accent and the `duration` in seconds.
   */
  export function stageProp(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStageProp>,
  ): Outcome {
    return playStageProp(context);
  }

  /**
   * Bring a held prop to a display pose on a screen cue and back, over any other
   * action.
   *
   * Events: `accent` at the pose and `restore` as it leaves.
   *
   * @param context The occurrence holding the `prop` in the named hand alone.
   */
  export function propCue(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStageProp.ICue>,
  ): Outcome {
    return playPropCue(context);
  }

  /**
   * Slap a partner's region with the open palm, across it.
   *
   * @param context The occurrence, with the struck region as `target`.
   */
  export function slap(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconStageFightParams["slap"]
    >,
  ): Outcome {
    return AutoMovieMotionHumanTouch.touch({
      ...context,
      params: {
        ...context.params,
        ...HUMAN_STAGE_TOUCH.slap,
        hand: AutoMovieMotionHumanDominance.hand(context, context.params.hand),
      },
    });
  }

  /**
   * Strike a partner's region with the back of the hand, across it.
   *
   * @param context The occurrence, with the struck region as `target`.
   */
  export function backhand(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconStageFightParams["backhand"]
    >,
  ): Outcome {
    return AutoMovieMotionHumanTouch.touch({
      ...context,
      params: {
        ...context.params,
        ...HUMAN_STAGE_TOUCH.backhand,
        hand: AutoMovieMotionHumanDominance.hand(context, context.params.hand),
      },
    });
  }

  /**
   * Poke a partner's region with the forefinger, `count` times.
   *
   * @param context The occurrence, with the poked region as `target`.
   */
  export function poke(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconStageFightParams["poke"]
    >,
  ): Outcome {
    return AutoMovieMotionHumanTouch.touch({
      ...context,
      params: {
        ...context.params,
        ...HUMAN_STAGE_TOUCH.poke,
        hand: AutoMovieMotionHumanDominance.hand(context, context.params.hand),
      },
    });
  }

  /**
   * Press the palm on a partner, or both palms, to shove them.
   *
   * @param context The occurrence, with the pushed region as `target` and the
   *   other hand's as `other`.
   */
  export function shove(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconStageFightParams["shove"]
    >,
  ): Outcome {
    return AutoMovieMotionHumanTouch.touch({
      ...context,
      params: {
        ...context.params,
        ...HUMAN_STAGE_TOUCH.shove,
        hand: AutoMovieMotionHumanDominance.hand(context, context.params.hand),
      },
    });
  }

  /**
   * Slap past a partner's region, half a hand's length clear of it
   * (provisional).
   *
   * @param context The occurrence, with the region passed as `target`.
   */
  export function stageSlap(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconStageFightParams["stageSlap"]
    >,
  ): Outcome {
    return AutoMovieMotionHumanTouch.touch({
      ...context,
      params: {
        ...context.params,
        ...HUMAN_STAGE_TOUCH.stageSlap,
        hand: AutoMovieMotionHumanDominance.hand(context, context.params.hand),
      },
    });
  }

  /**
   * Drive the rear palm heel at the target and stop at 0.85 of the way
   * (provisional).
   *
   * @param context The occurrence, with the target `at`.
   */
  export function stagePalmStrike(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconStageFightParams["stagePalmStrike"]
    >,
  ): Outcome {
    return AutoMovieMotionHumanStrike.punch({
      ...context,
      params: {
        ...context.params,
        technique: "palmHeel",
        hand: "rear",
        feint: 0.85,
      },
    });
  }

  /**
   * Drive the forehead at the target and stop at 0.85 of the way (provisional).
   *
   * @param context The occurrence, with the target `at`.
   */
  export function stageHeadbutt(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconStageFightParams["stageHeadbutt"]
    >,
  ): Outcome {
    return AutoMovieMotionHumanStrike.closeStrike({
      ...context,
      params: { ...context.params, technique: "headbutt", feint: 0.85 },
    });
  }
}
