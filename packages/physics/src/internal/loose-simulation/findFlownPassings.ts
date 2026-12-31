import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IFlightBody } from "../free-flight/IFlightBody";
import type { IFlightWay } from "../free-flight/IFlightWay";
import { STATE } from "../free-flight/STATE";
import { findLimitPassing } from "../free-flight/findLimitPassing";
import { readWays } from "../free-flight/readWays";
import { writeRootInto } from "../free-flight/writeRootInto";
import type { IPassing } from "../influence/IPassing";

/**
 * Find when a body that flies through a stretch first passes each of some limits, and how far it is proved that it does not.
 *
 * A limit with a bound is searched along the flight. One without is read as often as small steps would read it, and what
 * lies between stays open.
 *
 * @param body Its shape, which stands in the stretch.
 * @param ways Its flight through the stretch, without a gap.
 * @param end Second of the end. What jumps there belongs to what comes behind it.
 * @param time Seconds within which an event is told.
 * @param pictures Seconds within the stretch at which its states are stored too.
 * @returns One answer for each limit.
 */
export function findFlownPassings(
  body: IFlightBody,
  ways: readonly IFlightWay[],
  limits: readonly AutoMoviePhysicsInfluencePreparing.ILimit[],
  start: number,
  end: number,
  time: number,
  pictures: Iterable<number> = [],
): readonly IPassing[] {
  if (limits.length === 0) return [];
  const stop: number = AutoMovieGeometryMath.adjacentFloat64(end, false);
  const found: IPassing[] = limits.map((limit) =>
    limit.bound ? search(limit) : { second: null, open: null },
  );
  if (limits.every(({ bound }) => bound)) return found;

  const length: number = end - start;
  const count: number = Math.max(
    1,
    Math.ceil(Math.max(LEAST_RATE, Math.min(MOST_RATE, 1 / time)) * length - SAME),
  );
  const seconds: readonly number[] = [
    ...new Set([
      ...Array.from({ length: count }, (_, turn) =>
        turn + 1 === count ? end : start + (length * (turn + 1)) / count,
      ),
      ...pictures,
    ]),
  ].sort((a, b) => a - b);
  const shape: Float64Array = new Float64Array(15);
  body.read(start, shape);
  const state: Float64Array = new Float64Array(STATE);
  const turn: Float64Array = new Float64Array(9);
  const root: Float64Array = new Float64Array(STATE);
  for (const second of seconds) {
    const at: number = second === end ? stop : second;
    readWays(ways, second, state);
    writeRootInto(body, at, state, 1, shape, turn, root, false);
    for (const [index, { bound, over }] of limits.entries()) {
      if (bound || found[index]!.second !== null) continue;
      const value: number = over(at, root);
      if (value > -Infinity)
        found[index] = { second: value > 0 ? at : null, open: found[index]!.open ?? start };
    }
  }
  return found;

  function search(limit: AutoMoviePhysicsInfluencePreparing.ILimit): IPassing {
    let open: number | null = null;
    for (const way of ways) {
      const until: number = way.end < end ? way.end : stop;
      const own: IPassing = findLimitPassing(body, way, limit, way.start, until);
      open ??= own.open;
      if (own.second !== null) return { second: own.second, open };
    }
    return { second: null, open };
  }
}

/** Least and most readings in a second of a limit without a bound, as many as small steps of cords and of meshes. */
const LEAST_RATE: number = 480;
const MOST_RATE: number = 960;

/** Share of a reading that rounding adds to a stretch. */
const SAME: number = 1 / 1_024;
