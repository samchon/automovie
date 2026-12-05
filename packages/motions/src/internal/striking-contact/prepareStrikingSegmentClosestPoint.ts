import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** Read the closest point on the finite contact segment. */
export function prepareStrikingSegmentClosestPoint(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): (p: IAutoMovieVector3) => IAutoMovieVector3 {
  const ab: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(b, a);
  const len2: number = AutoMovieEngineVector3.dot(ab, ab);
  if (len2 < 1e-18) return (): IAutoMovieVector3 => a;
  return (p: IAutoMovieVector3): IAutoMovieVector3 => {
    const ratio: number = Math.min(
      1,
      Math.max(
        0,
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(p, a),
          ab,
        ) / len2,
      ),
    );
    return AutoMovieEngineVector3.add(
      a,
      AutoMovieEngineVector3.scale(ab, ratio),
    );
  };
}
