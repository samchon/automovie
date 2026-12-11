import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResult,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSwimImmersed,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanPhases,
} from "../../authoring/index";
import { AutoMovieMotionHumanWater } from "../../perform/AutoMovieMotionHumanWater";

/**
 * Float, glide head first or perform one breaststroke in still water.
 */
export function swimmingImmersed(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSwimImmersed>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, null> {
  const base: ReturnType<typeof AutoMovieMotionHumanWater.prepareImmersed> = AutoMovieMotionHumanWater.prepareImmersed(context);
  if (!base.success) return base;
  const phases: IAutoMovieMotionHumanPhases<"start" | "immersed" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "immersed",
          length: context.params.duration,
          fixed: true,
          event: false,
        },
      ],
    });
  return { ...base, value: AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: base.value,
    parts: [],
    family: "swim",
  }) };
}
