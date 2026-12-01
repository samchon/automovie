import type {
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { pendingAuthoringMember } from "../authoring/internal/pendingAuthoringMember";

/**
 * Reads prepared motions. It is the one place a motion is evaluated, so no
 * command and no template holds code that runs while a motion plays.
 */
export namespace AutoMovieMotionHumanEvaluator {
  /**
   * Read a prepared motion's posture at one second, solving and searching nothing.
   *
   * Modeled on ozz-animation `744eb9d`, `runtime/sampling_job.h`: `SamplingJob`.
   *
   * @param props The motion, the body, the second and the live inputs' frames.
   * @returns The posture on the channels read.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function sample(
    props: IAutoMovieMotionHumanEvaluator.ISample,
  ): IAutoMovieMotionHumanPosture {
    // Calls AutoMovieEngineMotionKeyChannels and AutoMovieEngineMotionTwoBone.
    return pendingAuthoringMember(
      "AutoMovieMotionHumanEvaluator.sample",
      "human-primitives",
      [props],
    );
  }
}
