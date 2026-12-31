import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IClearanceReadout } from "../clearance/IClearanceReadout";
import { boundPairWidth } from "../clearance/boundPairWidth";
import type { IWayMiss } from "./IWayMiss";
import type { IWayRun } from "./IWayRun";
import type { IWaySearch } from "./IWaySearch";
import type { IWaySide } from "./IWaySide";
import { leanAlong } from "./leanAlong";
import { listSides } from "./listSides";
import { missAt } from "./missAt";
import { placeDeclared } from "./placeDeclared";
import { readLeans } from "./readLeans";
import { readWayPair } from "./readWayPair";

/**
 * Find the departure that takes a pair out of its deepest miss on the best side.
 *
 * Along each side the pair is apart when both solids no longer overlap in that direction.
 * The least departure by the costs that shifts them so far is one pose. The cheapest of
 * those that keep all gaps is taken, or the one that misses least. Where it misses because
 * a turn does not shift evenly, it is pushed once more by what is missing.
 *
 * @returns The departure with all that it misses there, or `null` when no freedom brings the
 *   pair farther apart.
 */
export function findSide(
  search: IWaySearch,
  run: IWayRun,
): IWaySide | null {
  const { ease, pairs, places, props, seconds, slack, work } = search;
  const { at, index, missing } = run.deepest;
  const { pair } = pairs[index]!;
  const second: number = seconds[at]!;
  const none: Float64Array = new Float64Array(ease.length);
  // The way may keep its key over all of these seconds.
  const held: readonly number[] = seconds.slice(run.from, run.to + 1);

  placeDeclared(search, at);
  const normal: Float64Array = readWayPair(search, index, 0).normal;
  const { pointA, pointB }: IClearanceReadout = work.best;
  const points: readonly [typeof pointA, typeof pointB] = [
    { ...pointA },
    { ...pointB },
  ];
  // A solid without known corners, and one around the other, is left by the shortest way alone.
  const sides: readonly Float64Array[] =
    pair.type === "inside" || pair.a.hull === null || pair.b.hull === null
      ? [normal]
      : listSides(search, run, normal, points);
  // The sides were read from other seconds.
  placeDeclared(search, at);
  const scratch: Float64Array = new Float64Array(3);
  const shifts: readonly number[] = sides.map((side) => slack + (side === normal
    ? missing
    : pair.gap - boundPairWidth(pair, side, places, places, scratch)));
  const leans: Float64Array = readLeans(search, index, second, none, points);

  let best: ISide | null = null;
  /** The side whose pose stands in the places, or `null` when it is not known. */
  let placed: ISide | null = null;
  for (const [number, side] of sides.entries()) {
    placed = trySide(
      push(none, leans, side, shifts[number]!),
    );
    if (placed !== null && (best === null || isBetter(placed, best)))
      best = placed;
  }
  if (best === null || best.missing === 0) return best;

  if (placed !== best) {
    search.observer?.debit("operations");
    props.pose(second, best.departures, places);
  }
  const { near, normal: way } = readWayPair(search, index, 0);
  const pushed: ISide | null = near >= -slack
    ? null
    : trySide(
        push(
          best.departures,
          readLeans(search, index, second, best.departures, [
            { ...work.best.pointA },
            { ...work.best.pointB },
          ]),
          way,
          slack - near,
        ),
      );
  if (pushed !== null && isBetter(pushed, best)) best = pushed;
  return best.missing < missing ? best : null;

  /** The least departure beyond a pose that shifts the points by some metres along a direction. */
  function push(
    from: Float64Array,
    moves: Float64Array,
    direction: Float64Array,
    shift: number,
  ): Float64Array | null {
    const slope: Float64Array = leanAlong(moves, direction);
    const whole: number = slope.reduce(
      (sum, value, k) => sum + value * value * ease[k]!,
      0,
    );
    if (whole === 0) return null;
    const change: Float64Array = slope.map(
      (value, k) => (ease[k]! * value * shift) / whole,
    );
    // A turn follows its tangent no further than about the shift that is asked.
    const carried: number = change.reduce(
      (most, value, k) =>
        Math.max(
          most,
          Math.abs(value) * AutoMovieGeometryMath.hypot(moves[3 * k]!, moves[3 * k + 1]!, moves[3 * k + 2]!),
        ),
      0,
    );
    const share: number = Math.min(1, (ASIDE * shift) / carried);
    const departures: Float64Array = from.map(
      (value, k) => value + share * change[k]!,
    );
    for (const one of held) props.hold(one, departures);
    return departures;
  }

  /** Read one pose, `null` where there is none. */
  function trySide(departures: Float64Array | null): ISide | null {
    if (departures === null) return null;
    search.observer?.debit("operations");
    if (!props.pose(second, departures, places)) return null;
    const misses: readonly IWayMiss[] = missAt(search, second).map((one) => ({ ...one, at }));
    return {
      at,
      departures,
      misses,
      missing: misses.reduce(
        (most, one) => Math.max(most, one.missing),
        0,
      ),
      cost: departures.reduce(
        (sum, value, k) => sum + (value * value) / ease[k]!,
        0,
      ),
    };
  }
}

/** A pose beside what is in the way. */
interface ISide extends IWaySide {
  /** Metres below the gap of the worst pair, 0 when all are kept. */
  readonly missing: number;
  /** Its squared departures by their costs. */
  readonly cost: number;
}

/**
 * Dimensionless trust-region cap on how far a single degree of freedom may
 * carry a contact point per unit shift along the chosen search direction
 * (Kolda, Lewis and Torczon, SIAM Review 45(3), 2003); scale-invariant across
 * length units. When no sampled direction reduces clearance miss, `findSide`
 * returns `null` and `findWay` keeps the declared trajectory with `left` naming
 * the remaining miss.
 */
const ASIDE: number = 2;

/**
 * Dimensionless relative improvement floor (`1e-9`) breaking floating-point
 * ties between symmetric search directions; scale-invariant across length and
 * cost units.
 */
const BETTER: number = 1e-9;

function isBetter(one: ISide, other: ISide): boolean {
  return one.missing < other.missing * (1 - BETTER) ||
    (one.missing <= other.missing &&
    one.cost < other.cost * (1 - BETTER));
}
