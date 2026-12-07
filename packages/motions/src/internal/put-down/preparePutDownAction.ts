import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPutDown,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";

import { PUT_DOWN_CUTS } from "./PUT_DOWN_CUTS";

/** Prepare placement and keep the existing cuts bound to finger release. */
export function preparePutDownAction(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPutDown.IParams>,
): IAutoMovieMotionHumanPrepared {
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    ...AutoMovieMotionHumanCustody.preparePutDown(context),
    family: "putDown",
    interrupts: PUT_DOWN_CUTS,
    overlay: true,
  });
}
