import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { UP } from "../../reference-frames/UP";
import type { ILine as IRopeLineLine } from "../rope-line/ILine";

/**
 * The unit direction from a rope's line to a point, square to the line:
 * where a hand closes round the rope from; straight up when the point lies
 * on the line.
 */
export function prepareToward(
  line: IRopeLineLine,
): (point: IAutoMovieVector3) => IAutoMovieVector3 {
  return (point: IAutoMovieVector3): IAutoMovieVector3 => {
    const d: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      point,
      line.low,
    );
    const across: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      d,
      AutoMovieCoreVector3.scale(
        line.axis,
        AutoMovieCoreVector3.dot(d, line.axis),
      ),
    );
    return AutoMovieCoreVector3.length(across) > 1e-6
      ? AutoMovieCoreVector3.normalize(across)
      : UP;
  };
}
