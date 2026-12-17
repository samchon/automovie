import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IReachDisc } from "./IReachDisc";
import { contains } from "./contains";
import { nearestInDisc } from "./nearestInDisc";

/** The displacement closest to zero in the intersection of the reach discs. */
export function nearestInDiscs(
  first: IReachDisc,
  second: IReachDisc,
  ...others: IReachDisc[]
): IAutoMovieVector3 | undefined {
  const discs: IReachDisc[] = [first, second, ...others];
  let best: IAutoMovieVector3 | undefined;
  let distance: number = Infinity;
  function consider(
    point: IAutoMovieVector3,
    a: IReachDisc,
    b?: IReachDisc,
  ): void {
    const norm: number = AutoMovieCoreVector3.length(point);
    if (norm >= distance) return;
    for (const disc of discs)
      if (disc !== a && disc !== b && !contains(disc, point)) return;
    best = point;
    distance = norm;
  }
  // A nearest point either projects onto one boundary or belongs to a
  // common chord. A third constraint can leave only the farther endpoint.
  for (const disc of discs) consider(nearestInDisc(disc), disc);
  if (best !== undefined) return best;
  for (let i: number = 0; i < discs.length; ++i)
    for (let j: number = i + 1; j < discs.length; ++j)
      chord(discs[i]!, discs[j]!, consider);
  return best;
}

function chord(
  first: IReachDisc,
  second: IReachDisc,
  consider: (p: IAutoMovieVector3, a: IReachDisc, b: IReachDisc) => void,
): void {
  // Both constraints bind. Eberly, Intersection of Linear and Circular
  // Components in 2D, section 4, constructs the common chord.
  // https://www.geometrictools.com/Documentation/IntersectionLine2Circle2.pdf
  const delta: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    second.center,
    first.center,
  );
  const distance: number = AutoMovieCoreVector3.length(delta);
  if (
    distance === 0 ||
    distance > first.radius + second.radius ||
    distance < Math.abs(first.radius - second.radius)
  )
    return;
  const along: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
    delta,
    1 / distance,
  );
  const offset: number =
    (first.radius ** 2 - second.radius ** 2 + distance ** 2) / (2 * distance);
  const center: IAutoMovieVector3 = first.radius === second.radius
    ? AutoMovieCoreVector3.addScaled(first.center, delta, 0.5)
    : AutoMovieCoreVector3.addScaled(first.center, along, offset);
  const half: number = Math.sqrt(Math.max(0, first.radius ** 2 - offset ** 2));
  const across: IAutoMovieVector3 = { x: -along.z, y: 0, z: along.x };
  consider(AutoMovieCoreVector3.addScaled(center, across, half), first, second);
  if (half > 0)
    consider(AutoMovieCoreVector3.addScaled(center, across, -half), first, second);
}
