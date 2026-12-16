import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanSwimImmersed,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  type AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanPhases,
} from "../../primitives/human/authoring/index";
import { AutoMovieMotionHumanWater } from "../../primitives/human/perform/AutoMovieMotionHumanWater";
import { compileSwimmingImmersed } from "./compileSwimmingImmersed";

/**
 * Float, glide head first or perform one breaststroke in still water.
 */
export function swimmingImmersed(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSwimImmersed>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const base: ReturnType<typeof AutoMovieMotionHumanWater.prepareImmersed> = AutoMovieMotionHumanWater.prepareImmersed(
    context,
  );
  if (!base.success) return base;
  const clock: IAutoMovieResult<IAutoMovieMotionHumanPhases<"start" | "immersed" | "end">, IAutoMovieMotionError, null> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        {
          name: "immersed",
          length: context.params.duration,
          fixed: true,
          event: false,
        },
      ],
    });
  if (!clock.success) return base.warnings === undefined ? clock : {
    ...clock,
    warnings: [...base.warnings, ...(clock.warnings ?? [])],
  };
  const prepared: ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> = compileSwimmingImmersed(context, {
    clocks: [clock.value],
    parts: [base],
  });
  return clock.warnings === undefined
    ? prepared
    : {
        ...prepared,
        warnings: [...clock.warnings, ...(prepared.warnings ?? [])],
      };
}
