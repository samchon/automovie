import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
} from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { publishPutDownAction } from "./publishPutDownAction";

/** Prepare a placement through an opening with the put-down's cuts. */
export function preparePutDownApertureAction(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCustody.IPutDownAperture>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  return publishPutDownAction(
    context,
    AutoMovieMotionHumanCustody.preparePutDownAperture(context),
  );
}
