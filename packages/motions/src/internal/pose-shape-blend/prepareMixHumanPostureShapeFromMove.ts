import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

export function prepareMixHumanPostureShapeFromMove(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  weight: number,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    a,
    AutoMovieEngineVector3.scale(AutoMovieEngineVector3.subtract(b, a), weight),
  );
}
