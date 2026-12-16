import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPutDown,
} from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { PUT_DOWN_CUTS } from "./PUT_DOWN_CUTS";
import { compilePutDownAction } from "./compilePutDownAction";

/** Prepare the normal placement template with its socket and approach findings. */
export function preparePutDownAction(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPutDown.IParams>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  return compilePutDownAction(context, { interrupts: PUT_DOWN_CUTS });
}
