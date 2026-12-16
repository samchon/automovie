import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
} from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { PUT_DOWN_CUTS } from "./PUT_DOWN_CUTS";
import { compilePutDownApertureAction } from "./compilePutDownApertureAction";

/** Prepare a placement through an opening with the put-down's cuts. */
export function preparePutDownApertureAction(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCustody.IPutDownAperture>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  return compilePutDownApertureAction(context, { interrupts: PUT_DOWN_CUTS });
}
