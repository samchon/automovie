import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { prepareStepSlip } from "../human-reaction/environment/prepareStepSlip";

/**
 * Slide both soles on a single inclined plane.
 */
export function stepSlip<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanStep.ISlip<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  return prepareStepSlip(context, props, () =>
    AutoMovieMotionHumanBase.entered(context, props),
  );
}
