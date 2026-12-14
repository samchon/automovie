import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

export function prepareMixHumanPostureShapeFromMove(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  weight: number,
): IAutoMovieVector3 {
  return AutoMovieCoreVector3.add(
    a,
    AutoMovieCoreVector3.scale(AutoMovieCoreVector3.subtract(b, a), weight),
  );
}
