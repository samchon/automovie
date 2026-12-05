import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanSwimImmersed, IAutoMovieMotionHumanPrepared, IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionHumanPhases } from "@automovie/interface";
import { AutoMovieMotionHumanPhases, AutoMovieMotionHumanAuthoring } from "../../authoring/index";
import { AutoMovieMotionHumanWater } from "../../perform/AutoMovieMotionHumanWater";

/**
 * Float, glide head first or perform one breaststroke in still water.
 */
export function swimmingImmersed(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSwimImmersed>,
): IAutoMovieMotionHumanPrepared {
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanWater.prepareImmersed(context);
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
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [],
    family: "swim",
  });
}
