import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ILine as IRopeLineLine } from "./ILine";

/**
 * The point of a line at a height, clamped to its ends.
 * Parameter line: The line.
 * Parameter height: The height, world metres.
 * Returns: The point on the line at that height, or the nearer end.
 */
export function prepareAtHeight(
  line: IRopeLineLine,
): (height: number) => IAutoMovieVector3 {
  // A level line has one place at every height: its middle.
  if (Math.abs(line.axis.y) < 1e-6) {
    const middle: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
      line.low,
      line.high,
    )(0.5);
    return (): IAutoMovieVector3 => middle;
  }
  return (height: number): IAutoMovieVector3 => {
    const along: number = (height - line.low.y) / line.axis.y;
    return AutoMovieEngineVector3.add(
      line.low,
      AutoMovieEngineVector3.scale(
        line.axis,
        Math.max(0, Math.min(line.length, along)),
      ),
    );
  };
}
