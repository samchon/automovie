import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsWaySearch } from "../../services/AutoMoviePhysicsWaySearch";
import type { IWayKey } from "./IWayKey";
import type { IWayMiss } from "./IWayMiss";
import type { IWayRun } from "./IWayRun";
import type { IWaySearch } from "./IWaySearch";
import { deepestOf } from "./deepestOf";
import { findRun } from "./findRun";
import { findSide } from "./findSide";
import { prepareWaySearch } from "./prepareWaySearch";
import { readWay } from "./readWay";
import { writeDepartures } from "./writeDepartures";

/**
 * Lead a movement past what it comes too near to, by one more key at the deepest second.
 *
 * Where the way eased into that key and out of it still touches, the key is held over all
 * seconds that are missed, once. Of these ways the one that misses least is taken.
 */
export function findWay(
  props: AutoMoviePhysicsWaySearch.IProps,
): IAutoMovieStagingResult<AutoMoviePhysicsWaySearch.IWay, AutoMoviePhysicsWaySearch.IWay> {
  const { errors, search } = prepareWaySearch(props);
  const value: AutoMoviePhysicsWaySearch.IWay = lead(search);
  return errors.length > 0
    ? { success: false, value, errors }
    : { success: true, value };
}

function lead(search: IWaySearch): AutoMoviePhysicsWaySearch.IWay {
  const { ease, pairs, seconds } = search;
  if (seconds.length < 2) return { departures: [], left: null };
  const [start, end] = [seconds[0]!, seconds[seconds.length - 1]!].map((
    second,
  ): IWayKey => ({ second, departures: new Float64Array(ease.length) }));
  // At the seconds that are kept the declared way has a pose.
  const declared: readonly IWayMiss[] = readWay(search, [start!, end!])!;
  const declaredByAt: IWayMiss[][] = Array.from({ length: seconds.length }, () => []);
  for (let i: number = 0; i < declared.length; ++i) {
    const miss: IWayMiss = declared[i]!;
    declaredByAt[miss.at]!.push(miss);
  }
  const run: IWayRun | null = findRun(search, declared);
  const side: Float64Array | null = run === null ? null : findSide(search, run);
  let best: IWayTried = { keys: null, misses: declared };
  if (run !== null && side !== null) {
    const second: number = seconds[run.deepest.at]!;
    const passed: readonly IWayMiss[] | null = attempt([second]);
    if (passed !== null && passed.length > 0) {
      const missed: readonly number[] = [second, ...passed.map(({ at }) => seconds[at]!)].filter(
        (one) => one > start!.second && one < end!.second,
      );
      const [first, last] = [Math.min(...missed), Math.max(...missed)];
      if (first < last) attempt([first, last]);
    }
  }
  const left: IWayMiss | null = deepestOf(best.misses);
  return {
    departures: best.keys === null ? [] : writeDepartures(best.keys),
    left: left === null
      ? null
      : {
          pair: pairs[left.index]!.pair.number,
          second: seconds[left.at]!,
          missing: left.missing,
        },
  };

  /** Read the way that has the side at some seconds, and keep it where it misses less. */
  function attempt(at: readonly number[]): readonly IWayMiss[] | null {
    const keys: readonly IWayKey[] = [
      start!,
      ...at.map((second) => ({ second, departures: side! })),
      end!,
    ];
    const misses: readonly IWayMiss[] | null = readWay(search, keys, declaredByAt);
    if (
      misses !== null &&
      (deepestOf(misses)?.missing ?? 0) < (deepestOf(best.misses)?.missing ?? 0)
    )
      best = { keys, misses };
    return misses;
  }
}

/** A way with what it misses. */
interface IWayTried {
  /** `null` for the declared one. */
  readonly keys: readonly IWayKey[] | null;
  readonly misses: readonly IWayMiss[];
}
