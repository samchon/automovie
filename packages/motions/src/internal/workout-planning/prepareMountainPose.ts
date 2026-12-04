import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanStand,
} from "@automovie/interface";

import { AutoMovieMotionHumanEveryday } from "../../everyday/AutoMovieMotionHumanEveryday";

/** Apply the mountain-pose hold to an otherwise authored standing entry. */
export function prepareMountainPose(
  context: IAutoMovieMotionHumanActionContext<
    Omit<IAutoMovieMotionHumanStand.IParams, "hold">
  >,
): IAutoMovieMotionHumanPrepared {
  return AutoMovieMotionHumanEveryday.stand({
    ...context,
    params: { ...context.params, hold: 10 },
  });
}
