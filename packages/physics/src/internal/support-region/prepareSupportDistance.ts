import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IRegionReach } from "./IRegionReach";
import type { ISupportDistance } from "./ISupportDistance";
import type { ISupportRegionProps } from "./ISupportRegionProps";
import type { IUnbalancedSupport } from "./IUnbalancedSupport";
import { prepareSupportSearch } from "./prepareSupportSearch";

/**
 * Prepare how far the line of a force runs outside of the region that its contacts can bear.
 *
 * The region is convex and a search gives its farthest place along any direction, so its nearest place needs no
 * outline. From a place `q` of the region the farthest one towards `p` tells how much nearer any other place can lie.
 * While that is more than the tolerance it joins the places before it, and the nearest place of their hull is the
 * next `q`. In a plane three places are enough. Each distance is that of a place that is borne, and the plane of
 * the last search proves that no other one is nearer by more than the tolerance.
 *
 * @reference Gilbert, An Iterative Procedure for Computing the Minimum of a Quadratic Form on a Convex Set, SIAM J. Control 4(1), 1966.
 * @reference Gilbert, Johnson and Keerthi, A fast procedure for computing the distance between complex objects, IEEE J. Robotics and Automation 4(2), 1988: the hull of the last places.
 * @returns A reader of a force in newtons with a positive part along y, its twist in newton metres and a place on
 *   its line in metres. The distance is counted level at the height of that place.
 */
export function prepareSupportDistance(
  { contacts, tolerance }: ISupportRegionProps,
): (
  force: IAutoMovieVector3,
  twist: number,
  place: IAutoMovieVector3,
) => ISupportDistance | IUnbalancedSupport {
  const { middle, carry }: ReturnType<typeof prepareSupportSearch> = prepareSupportSearch(
    { contacts },
  );
  // Half the tolerance is budgeted for the excess of the searches; use a quarter so the
  // combined distance bound stays strictly inside `tolerance`.
  const searchExcess: number = tolerance / 4;
  return (force, twist, place): ISupportDistance | IUnbalancedSupport => {
    const carried: ReturnType<typeof carry> = carry(force, twist, false);
    if (!carried.success) return carried;
    const { push, reach } = carried;
    const rise: number = place.y - middle.y;
    // Every place is told as it lies about the asked one, on the level of the mean contact.
    const x: number = place.x - middle.x - rise * push.x;
    const z: number = place.z - middle.z - rise * push.z;
    const away: number = Math.sqrt(x * x + z * z);
    const first: IRegionReach = away > 0
      ? reach(x / away, z / away, searchExcess)
      : reach(1, 0, searchExcess);
    if (first.open) return { success: true, distance: null };
    let hull: readonly IOffset[] = [{ x: first.x - x, z: first.z - z }];
    let nearest: IOffset = hull[0]!;
    let distance: number = lengthOf(nearest);
    while (distance > 0) {
      const toX: number = -nearest.x / distance;
      const toZ: number = -nearest.z / distance;
      const found: IRegionReach = reach(toX, toZ, searchExcess);
      if (found.open) return { success: true, distance: null };
      const next: IOffset = { x: found.x - x, z: found.z - z };
      // Half the tolerance is for this bound, the other half for the excess of the searches.
      if (toX * next.x + toZ * next.z + distance <= tolerance / 2) break;
      const drawn: IDrawn = drawNearest([...hull, next]);
      const nearer: number = lengthOf(drawn.nearest);
      if (nearer >= distance) return { success: true, distance: null };
      ({ hull, nearest } = drawn);
      distance = nearer;
    }
    return { success: true, distance };
  };
}

/** A place of the region as it lies from the asked one, metres. */
interface IOffset {
  readonly x: number;
  readonly z: number;
}

/** The nearest place of a hull to the asked one, with the places between which it lies. */
interface IDrawn {
  readonly hull: readonly IOffset[];
  readonly nearest: IOffset;
}

function lengthOf({ x, z }: IOffset): number {
  return Math.sqrt(x * x + z * z);
}

/** Find the nearest place of the hull of two or three places. */
function drawNearest(places: readonly IOffset[]): IDrawn {
  if (places.length === 3) {
    const [a, b, c] = places as readonly [IOffset, IOffset, IOffset];
    const turns: readonly number[] = [turnOf(a, b), turnOf(b, c), turnOf(c, a)];
    // The asked place is on the same side of all three sides, so it lies inside.
    if (turns.every((one) => one > 0) || turns.every((one) => one < 0))
      return { hull: places, nearest: { x: 0, z: 0 } };
  }
  let best: IDrawn = { hull: [places[0]!], nearest: places[0]! };
  for (let i: number = 0; i < places.length; ++i)
    for (let j: number = i + 1; j < places.length; ++j) {
      const from: IOffset = places[i]!;
      const to: IOffset = places[j]!;
      const x: number = to.x - from.x;
      const z: number = to.z - from.z;
      const squared: number = x * x + z * z;
      const part: number = squared > 0
        ? Math.min(1, Math.max(0, -(from.x * x + from.z * z) / squared))
        : 0;
      const nearest: IOffset = part === 0
        ? from
        : part === 1
          ? to
          : { x: from.x + part * x, z: from.z + part * z };
      if (lengthOf(nearest) < lengthOf(best.nearest))
        best =
          { hull: part === 0 ? [from] : part === 1 ? [to] : [from, to], nearest };
    }
  return best;
}

/** Twice the area that two places span with the asked one, with the sense of the turn between them. */
function turnOf(a: IOffset, b: IOffset): number {
  return a.x * b.z - a.z * b.x;
}
