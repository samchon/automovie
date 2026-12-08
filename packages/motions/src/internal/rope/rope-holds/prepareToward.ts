import { AutoMovieEngineVector3 } from "@automovie/engine";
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
    const d: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      point,
      line.low,
    );
    const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      d,
      AutoMovieEngineVector3.scale(
        line.axis,
        AutoMovieEngineVector3.dot(d, line.axis),
      ),
    );
    return AutoMovieEngineVector3.length(across) > 1e-6
      ? AutoMovieEngineVector3.normalize(across)
      : UP;
  };
}
