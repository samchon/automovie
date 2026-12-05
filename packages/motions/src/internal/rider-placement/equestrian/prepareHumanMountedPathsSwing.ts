import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The hips a share of the way between two keys: straight, or about a pivot,
 * the direction turned and the distance from the pivot blended, so the hips
 * never come nearer to or further from the feet than at both ends.
 * Parameter from: The earlier hips.
 * Parameter to: The later hips.
 * Parameter about: The pivot, or none for a straight way.
 * Returns: A reader of the ratio, 0 to 1, giving the hips.
 */
export function prepareHumanMountedPathsSwing(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  about: IAutoMovieVector3 | undefined,
): (ratio: number) => IAutoMovieVector3 {
  const straight: (ratio: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(from, to);
  if (about === undefined) return straight;
  const a: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(from, about);
  const b: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(to, about);
  const ra: number = AutoMovieEngineVector3.length(a);
  const rb: number = AutoMovieEngineVector3.length(b);
  const unitA: IAutoMovieVector3 = AutoMovieEngineVector3.scale(a, 1 / ra);
  const unitB: IAutoMovieVector3 = AutoMovieEngineVector3.scale(b, 1 / rb);
  const direction: (ratio: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(unitA, unitB);
  return (ratio: number): IAutoMovieVector3 => {
    const turned: IAutoMovieVector3 = direction(ratio);
    const length: number = AutoMovieEngineVector3.length(turned);
    if (length < 1e-6) return straight(ratio);
    return AutoMovieEngineVector3.add(
      about,
      AutoMovieEngineVector3.scale(turned, (ra + (rb - ra) * ratio) / length),
    );
  };
}
