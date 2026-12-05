import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanRoot,
} from "@automovie/interface";

import { placeHumanRoot } from "../body-placement/placeHumanRoot";

/**
 * The body displaced by an offset that varies with time.
 * Parameter props: The window and the offset.
 * Returns: The primitive, on the root.
 */
export function travelHumanRoot(
  props: IAutoMovieMotionHumanRoot.ITravel,
): IAutoMovieMotionHumanPrimitive {
  return {
    channels: ["root"],
    reads: ["root"],
    start: props.start,
    end: props.end,
    write: (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
    ): IAutoMovieMotionHumanPosture => placeHumanRoot(posture, props.offset(t)),
  };
}
