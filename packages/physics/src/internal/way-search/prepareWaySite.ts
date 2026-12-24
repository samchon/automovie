import type { IClearanceReadout } from "../clearance/IClearanceReadout";
import { placePoint } from "../clearance/placePoint";
import { turnDirection } from "../clearance/turnDirection";
import type { IWayBreach } from "./IWayBreach";
import type { IWayPair } from "./IWayPair";
import type { IWaySearch } from "./IWaySearch";
import type { IWaySite } from "./IWaySite";
import { WAY_INSTANTS } from "./WAY_INSTANTS";
import { askedBeyond } from "./askedBeyond";
import { placeWay } from "./placeWay";
import { readLeans } from "./readLeans";
import { readRoom } from "./readRoom";
import { readWayPair } from "./readWayPair";
import { squareDirection } from "./squareDirection";

/**
 * Take the points of a breach of the declared way, and the plane in which they can be
 * led past each other.
 *
 * Nothing is won along the motion of one against the other: it changes the second and
 * not the side. In the plane square to it, a shift by both balls, the gap and what the
 * balls stand beside each other brings any two solids apart on every side. Where the
 * freedoms cannot carry the points so far, the shift ends at what they can.
 *
 * @returns `null` when no freedom moves the points against each other.
 */
export function prepareWaySite(
  search: IWaySearch,
  { index, share }: IWayBreach,
): IWaySite | null {
  const { places, work, ease } = search;
  const none: Float64Array = new Float64Array(ease.length);
  const way: IWayPair = search.pairs[index]!;
  const { a, b, gap } = way.pair;
  if (!placeWay(search, share, none)) return null;
  const asked: number = askedBeyond(search, way, share);
  const normal: Float64Array = readWayPair(search, way, asked).normal;
  const { pointA, pointB }: IClearanceReadout = work.best;
  const leans: Float64Array = readLeans(
    search,
    index,
    share,
    none,
    { ...pointA },
    { ...pointB },
  );
  const points: Float64Array = new Float64Array(6);
  turnDirection(
    places,
    7 * a.link,
    -1,
    pointA.x - places[7 * a.link]!,
    pointA.y - places[7 * a.link + 1]!,
    pointA.z - places[7 * a.link + 2]!,
    points.subarray(0, 3),
  );
  turnDirection(
    places,
    7 * b.link,
    -1,
    pointB.x - places[7 * b.link]!,
    pointB.y - places[7 * b.link + 1]!,
    pointB.z - places[7 * b.link + 2]!,
    points.subarray(3, 6),
  );
  const between: Float64Array = spread(
    points.subarray(0, 3),
    points.subarray(3, 6),
  );
  const centres: Float64Array = spread(a.ball, b.ball);
  // The axes of the first link, for when neither the breach nor the motion gives a direction.
  const axes: readonly Float64Array[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(
    ([x, y, z]) => {
      const axis: Float64Array = new Float64Array(3);
      turnDirection(places, 7 * a.link, 1, x!, y!, z!, axis);
      return axis;
    },
  );

  const room: Float64Array = readRoom(search, share);
  const carried: number = ease.reduce((sum, _, k) => {
    const lean: number = Math.hypot(
      leans[3 * k]!,
      leans[3 * k + 1]!,
      leans[3 * k + 2]!,
    );
    return lean === 0
      ? sum
      : sum + lean * Math.max(-room[2 * k]!, room[2 * k + 1]!);
  }, 0);
  if (carried === 0) return null;
  // A ground has no ball. Twice the other one lifts all of it out.
  const radii: readonly [number, number] = [a.ball[3]!, b.ball[3]!];
  const apart: number = (radii[0] === Infinity ? radii[1] : radii[0]) +
    (radii[1] === Infinity ? radii[0] : radii[1]) +
    gap +
    1.5 * asked;

  const step: number = 1 / WAY_INSTANTS;
  if (!placeWay(search, share - step, none)) return null;
  const before: Float64Array = spread(
    points.subarray(0, 3),
    points.subarray(3, 6),
  );
  if (!placeWay(search, share + step, none)) return null;
  const motion: Float64Array = spread(points.subarray(0, 3), points.subarray(3, 6)).map(
    (value, axis) => value - before[axis]!,
  );
  const [first, second] = squareDirection(normal, motion, axes);
  // The middle of a ground lies nowhere, and twice the other ball is enough there.
  const beside: number = radii.includes(Infinity)
    ? 0
    : Math.hypot(
        ...[first, second].map((direction) => direction.reduce((
          sum,
          value,
          axis,
        ) => sum + value * centres[axis]!, 0)),
      );
  return {
    index,
    share,
    points,
    between,
    directions: [first, second],
    extent: Math.min(apart + beside, carried),
    room,
    free: null,
  };

  /** From a point of A to one of B at the pose that was placed last. */
  function spread(first: Float64Array, last: Float64Array): Float64Array {
    const from: Float64Array = new Float64Array(3);
    const to: Float64Array = new Float64Array(3);
    placePoint(places, 7 * a.link, first, 0, from);
    placePoint(places, 7 * b.link, last, 0, to);
    return to.map((value, axis) => value - from[axis]!);
  }
}
