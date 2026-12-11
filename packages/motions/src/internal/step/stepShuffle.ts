import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";
import { stepShuffleResult } from "./stepShuffleResult";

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
  const shuffled: ReturnType<typeof stepShuffleResult> = stepShuffleResult(context, props);
  for (const warning of shuffled.warnings ?? []) context.notice?.(warning);
  return requireHumanValidation(shuffled);
}
