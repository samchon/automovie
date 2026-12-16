import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPutDown,
} from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { custodyPreparePutDown } from "../custody/custodyPreparePutDown";
import { publishPutDownAction } from "./publishPutDownAction";

/** Prepare the normal placement template with its socket and approach findings. */
export function preparePutDownAction(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPutDown.IParams>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  return publishPutDownAction(context, custodyPreparePutDown(context));
}
