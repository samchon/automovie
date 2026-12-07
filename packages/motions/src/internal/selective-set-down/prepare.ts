import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanSelectiveSetDown, IAutoMovieMotionHumanPrepared } from "@automovie/interface";
import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";

export function prepare(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSelectiveSetDown.IStage>,
): IAutoMovieMotionHumanPrepared {
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    ...AutoMovieMotionHumanCustody.prepareSelectivePlacement(context, context.params),
    parts: [],
    interrupts: {},
  });
}
