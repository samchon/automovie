import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { PUT_DOWN_CUTS } from "./PUT_DOWN_CUTS";

/** Prepare a placement through an opening with the put-down's cuts. */
export function preparePutDownApertureAction(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCustody.IPutDownAperture>,
): IAutoMovieMotionHumanPrepared {
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    ...AutoMovieMotionHumanCustody.preparePutDownAperture(context),
    family: "putDown",
    interrupts: PUT_DOWN_CUTS,
    overlay: true,
  });
}
