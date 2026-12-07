import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IReachDisc } from "./IReachDisc";
import { contains } from "./contains";
import { nearestInDisc } from "./nearestInDisc";

/** The displacement closest to zero in the two reach discs. */
export function nearestInDiscs(
  first: IReachDisc,
  second: IReachDisc,
): IAutoMovieVector3 | undefined {
  const one: IAutoMovieVector3 = nearestInDisc(first);
  if (contains(second, one)) return one;
  const two: IAutoMovieVector3 = nearestInDisc(second);
  if (contains(first, two)) return two;
  // Both constraints bind. Eberly, Intersection of Linear and Circular
  // Components in 2D, section 4, constructs the common chord.
  // https://www.geometrictools.com/Documentation/IntersectionLine2Circle2.pdf
  const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    second.center,
    first.center,
  );
  const distance: number = AutoMovieEngineVector3.length(delta);
  if (
    distance === 0 ||
    distance > first.radius + second.radius ||
    distance < Math.abs(first.radius - second.radius)
  )
    return undefined;
  const along: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    delta,
    1 / distance,
  );
  const offset: number =
    (first.radius ** 2 - second.radius ** 2 + distance ** 2) / (2 * distance);
  const center: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    first.center,
    along,
    offset,
  );
  const half: number = Math.sqrt(Math.max(0, first.radius ** 2 - offset ** 2));
  const across: IAutoMovieVector3 = { x: -along.z, y: 0, z: along.x };
  return AutoMovieEngineVector3.addScaled(
    center,
    across,
    AutoMovieEngineVector3.dot(center, across) > 0 ? -half : half,
  );
}
