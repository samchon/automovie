import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { prepareHumanShuffle } from "../locomotion-shuffle/prepareHumanShuffle";

/**
 * One fighting-stance step that keeps the stance: the foot nearer the
 * direction of travel moves first, and the other follows without crossing
 * (IBA coaching manual pp. 36 to 39: forward, the lead foot then the rear;
 * back, the rear then the lead; sideways, the near foot then the far).
 */
export function stepShuffle<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanStep.IShuffle<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const clearance: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "step.clearance" });
  return {
    ...prepareHumanShuffle(context, props, clearance.value),
    defaults: [clearance.use],
  };
}
