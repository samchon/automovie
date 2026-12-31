import type { IAutoMovieStagingResult, IAutoMovieWorkObserver } from "@automovie/interface";

import type { AutoMoviePhysicsWaySearch } from "../../services/AutoMoviePhysicsWaySearch";
import type { IWayKey } from "./IWayKey";
import type { IWayMiss } from "./IWayMiss";
import type { IWayRun } from "./IWayRun";
import type { IWaySearch } from "./IWaySearch";
import type { IWaySide } from "./IWaySide";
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
 * seconds that are missed, once, as far as the joints admit it at each of them. Of these
 * ways the one that misses least is taken.
 */
export function findWay(
  props: AutoMoviePhysicsWaySearch.IProps,
  work?: IAutoMovieWorkObserver,
): IAutoMovieStagingResult<AutoMoviePhysicsWaySearch.IWay, AutoMoviePhysicsWaySearch.IWay> {
  const { errors, search } = prepareWaySearch(props, work);
  const value: AutoMoviePhysicsWaySearch.IWay = lead(work ? { ...search, observer: work } : search);
  return errors.length > 0
    ? { success: false, value, errors }
    : { success: true, value };
}

function lead(search: IWaySearch): AutoMoviePhysicsWaySearch.IWay {
  const { ease, pairs, props, seconds } = search;
  if (seconds.length < 2) return { departures: [], left: null };
  const departures = new Float64Array(ease.length);
  const start: IWayKey = { second: seconds[0]!, departures };
  const end: IWayKey = { second: seconds[seconds.length - 1]!, departures };
  const declared: readonly IWayMiss[] = readWay(search, [start, end])!;
  if (declared.length === 0) return { departures: [], left: null };
  const declaredByAt: IWayMiss[][] = Array.from({ length: seconds.length }, () => []);
  for (let i: number = 0; i < declared.length; ++i) {
    const miss: IWayMiss = declared[i]!;
    declaredByAt[miss.at]!.push(miss);
  }
  let best: IWayTried = { keys: null, deepest: deepestOf(declared) };
  // Every way is the declared one at both ends, so it misses no less than they do.
  const kept: IWayMiss | null = deepestOf([...declaredByAt[0]!, ...declaredByAt[seconds.length - 1]!]);
  const run: IWayRun | null = kept !== null && kept.missing >= best.deepest!.missing
    ? null
    : findRun(search, declared);
  const side: IWaySide | null = run === null ? null : findSide(search, run);
  if (run !== null && side !== null) {
    const second: number = seconds[run.deepest.at]!;
    // The second attempt needs all that this one misses, however much it is.
    search.observer?.debit("attempts");
    const passed: readonly IWayMiss[] | null = attempt([second], side.departures, side, Infinity);
    if (passed !== null && passed.length > 0) {
      let first = Infinity;
      let last = -Infinity;
      for (let i = -1; i < passed.length; ++i) {
        const time = i === -1 ? second : seconds[passed[i]!.at]!;
        if (time <= start.second || time >= end.second) continue;
        first = Math.min(first, time);
        last = Math.max(last, time);
      }
      if (first < last) {
        search.observer?.debit("attempts");
        search.observer?.debit("renewals");
        attempt(
          [first, last],
          heldOver(first, last, run, side.departures),
          side,
          best.deepest?.missing ?? 0,
        );
      }
    }
  }
  const left = best.deepest;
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

  /**
   * Bring the side back into what the joints admit at every second at which it stands whole.
   * It was already held over the run of the deepest pair, and other pairs may miss outside it.
   */
  function heldOver(
    first: number,
    last: number,
    { from, to }: IWayRun,
    side: Float64Array,
  ): Float64Array {
    const held: Float64Array = side.slice();
    for (const [at, second] of seconds.entries())
      if (second >= first && second <= last && (at < from || at > to))
        props.hold(second, held);
    return held;
  }

  /**
   * Read the way that has some departures at some seconds, and keep it where it misses less.
   *
   * @param limit Metres missed at one second from which on nothing more of the way is read.
   */
  function attempt(
    at: readonly number[],
    departures: Float64Array,
    side: IWaySide,
    limit: number,
  ): readonly IWayMiss[] | null {
    const keys: readonly IWayKey[] = [
      start,
      ...at.map((second) => ({ second, departures })),
      end,
    ];
    const misses: readonly IWayMiss[] | null = readWay(search, keys, declaredByAt, side, limit);
    if (misses !== null) {
      const deepest = deepestOf(misses);
      if ((deepest?.missing ?? 0) < (best.deepest?.missing ?? 0))
        best = { keys, deepest };
    }
    return misses;
  }
}

/** A way with what it misses. */
interface IWayTried {
  /** `null` for the declared one. */
  readonly keys: readonly IWayKey[] | null;
  readonly deepest: IWayMiss | null;
}
