import { placePoint } from "../clearance/placePoint";
import type { IWaySearch } from "./IWaySearch";
import type { IWaySite } from "./IWaySite";
import { placeWay } from "./placeWay";
import { readLeans } from "./readLeans";

/** Greatest number of steps to one pose. */
const STEPS: number = 6;
/** Share of a step's bound below which it changes nothing more. */
const STILL: number = 1e-3;
/** Share of the stiffness of both directions that is added to each, so that one that cannot be reached asks for nothing endless. */
const DAMPING: number = 1e-6;

/**
 * Find the pose of least cost in which the points of a site are shifted against each
 * other by two lengths in its plane.
 *
 * Each step is the least-squares solution for the motion at the last pose, measured
 * from no departure at all. It is cut to the room of each freedom, and to the length at
 * which one freedom alone would carry the points by the whole extent of the site,
 * because a turn follows its tangent no further.
 *
 * @param from Departures from which it starts.
 * @returns `null` when there is no pose on the way to it.
 */
export function shiftPoint(search: IWaySearch, site: IWaySite, wanted: readonly [number, number], from: Float64Array): Float64Array | null {
  const { ease, places } = search;
  const { a, b } = search.pairs[site.index]!.pair;
  const { directions, between, extent, room, points } = site;
  const pointA: Float64Array = new Float64Array(3), pointB: Float64Array = new Float64Array(3);
  let departures: Float64Array = from;
  for (let round: number = 0; round < STEPS; ++round) {
    if (!placeWay(search, site.share, departures)) return null;
    placePoint(places, 7 * a.link, points, 0, pointA);
    placePoint(places, 7 * b.link, points, 3, pointB);
    const leans: Float64Array = readLeans(search, site.index, site.share, departures,
      { x: pointA[0]!, y: pointA[1]!, z: pointA[2]! }, { x: pointB[0]!, y: pointB[1]!, z: pointB[2]! });
    const [first, second] = directions.map((direction) => ease.map((_, k) => direction[0]! * leans[3 * k]! + direction[1]! * leans[3 * k + 1]! + direction[2]! * leans[3 * k + 2]!)) as [Float64Array, Float64Array];
    const [left, right] = [first, second].map((slope, way) => {
      const direction: Float64Array = directions[way]!;
      const reached: number = pointA.reduce((sum, value, axis) => sum + direction[axis]! * (pointB[axis]! - value - between[axis]!), 0);
      return wanted[way]! - reached + slope.reduce((sum, value, k) => sum + value * departures[k]!, 0);
    }) as [number, number];
    const one: number = weigh(first, first), other: number = weigh(second, second), both: number = weigh(first, second);
    const damping: number = DAMPING * (one + other);
    if (damping === 0) return null;
    const area: number = (one + damping) * (other + damping) - both ** 2;
    const pull: number = ((other + damping) * left - both * right) / area;
    const push: number = ((one + damping) * right - both * left) / area;
    const change: Float64Array = ease.map((value, k) =>
      Math.min(Math.max(value * (first[k]! * pull + second[k]! * push), room[2 * k]!), room[2 * k + 1]!) - departures[k]!);
    // In units of the bound of each freedom.
    const size: number = change.reduce((most, value, k) => Math.max(most, (Math.abs(value) * Math.hypot(leans[3 * k]!, leans[3 * k + 1]!, leans[3 * k + 2]!)) / extent), 0);
    const share: number = size > 1 ? 1 / size : 1;
    departures = departures.map((value, k) => value + share * change[k]!);
    if (size < STILL) break;
  }
  return departures;

  function weigh(slope: Float64Array, against: Float64Array): number {
    return slope.reduce((sum, value, k) => sum + value * against[k]! * ease[k]!, 0);
  }
}
