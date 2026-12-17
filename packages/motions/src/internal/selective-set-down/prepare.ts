import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanSelectiveSetDown,
} from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { compileSelectivePlacementAction } from "./compileSelectivePlacementAction";

/** Play the staged placement over its own phase clock without interrupt cuts. */
export function prepare(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSelectiveSetDown.IStage>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  return compileSelectivePlacementAction(context, { interrupts: {} });
}
