import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsWaySearch } from "../../services/AutoMoviePhysicsWaySearch";
import { clearanceFinding } from "../clearance/clearanceFinding";
import type { IWayCurve } from "./IWayCurve";
import type { IWayFound } from "./IWayFound";
import type { IWayMiss } from "./IWayMiss";
import type { IWayPair } from "./IWayPair";
import type { IWayPass } from "./IWayPass";
import type { IWayScan } from "./IWayScan";
import type { IWaySearch } from "./IWaySearch";
import { WAY_INSTANTS } from "./WAY_INSTANTS";
import { countsAt } from "./countsAt";
import { loadBeam } from "./loadBeam";
import { passInLayers } from "./passInLayers";
import { passSite } from "./passSite";
import { placeWay } from "./placeWay";
import { prepareWaySearch } from "./prepareWaySearch";
import { readWayPair } from "./readWayPair";
import { scanWay } from "./scanWay";
import { smoothFromBreaches } from "./smoothFromBreaches";
import { wayFaults } from "./wayFaults";
import { writeDepartures } from "./writeDepartures";

/**
 * Find how a movement leaves its way as little as possible and comes back.
 *
 * First the smooth departure is laid that leads out of each breach by the shorter way.
 * Then the deepest breach is passed on eight sides. The cheapest of all is taken. Where
 * nothing leads past, layers of time are searched for a way that first goes elsewhere.
 */
export function findWay(
  props: AutoMoviePhysicsWaySearch.IProps,
): IAutoMovieStagingResult<AutoMoviePhysicsWaySearch.IFound> {
  const errors = wayFaults(props);
  if (errors.length > 0) return { success: false, value: null, errors };
  const { interval, freedoms, most } = props;
  const prepared: IWaySearch = prepareWaySearch(props);
  const none: Float64Array = new Float64Array(freedoms.length);

  // The ends stay on the declared way, so they are read before anything else.
  let block: IWayMiss | null = null;
  const pairs: IWayPair[] = [...prepared.pairs];
  for (const share of [0, 1] as const) {
    if (!placeWay(prepared, share, none)) return unread(prepared, share);
    for (const [index, pair] of pairs.entries()) {
      if (!countsAt(prepared, pair, share)) continue;
      const { near } = readWayPair(prepared, pair, Infinity);
      pairs[index] =
        { ...pair, held: share === 0 ? [Math.max(near, 0), pair.held[1]] : [pair.held[0], Math.max(near, 0)] };
      if (near < -pair.rounding && (block === null ||
        -near > block.missing))
        block = { index, share, missing: -near };
    }
  }
  if (block !== null)
    return answer("blocked", pairs, block, "The declared way itself misses the gap at an end of the interval, where it cannot be left.");

  const search: IWaySearch = { ...prepared, pairs };
  const declared: IWayCurve = loadBeam([], [], [], search.ease, 0);
  const steps: IWayScan | null = scanWay(search, declared, false);
  if (steps === null) return unread(search, null);
  const base: IWayScan | null = steps.breaches.length > 0
    ? steps
    : scanWay(search, declared, true);
  if (base === null) return unread(search, null);
  let best: IWayFound | null = base.breaches.length === 0
    ? { curve: declared, least: Math.min(steps.least, base.least) }
    : smoothFromBreaches(search, [], base, Infinity);
  if (base.breaches.length > 0) {
    const passes: IWayPass[] = [];
    for (
      const breach of
      [...base.breaches].sort((a, b) => a.excess - b.excess).slice(0, SITES)
    ) {
      const pass: IWayPass | null = passSite(search, breach, best);
      if (pass === null) continue;
      passes.push(pass);
      best = pass.best;
      if (best !== null) break;
    }
    // Only the deepest breach gives the departures of the layers. All pairs are read there.
    if (best === null && passes.length > 0)
      best = passInLayers(search, passes[0]!);
    if (best === null) {
      // The declared way was read whole and missed a gap, so the nearest way is known.
      if (search.spent)
        return answer("undecided", pairs, search.nearest!, `The ${most} poses were used up.`);
      if (passes.some(({ miss }) => miss === null))
        return answer("none", pairs, search.nearest!, "Poses beside the obstacle keep all gaps, but no smooth way through one of them does.");
      const miss: IWayMiss | null = passes.map((pass) => pass.miss).find((
        left,
      ) => left !== null && left.missing < Infinity) ??
        null;
      return miss !== null
        ? answer(
            "none",
            pairs,
            miss,
            "No pose that was tried at this second keeps all gaps.",
          )
        : answer(
            "none",
            pairs,
            search.nearest!,
            "No coordinate that may leave its way moves these solids past each other.",
          );
    }
  }
  return {
    success: true,
    value: {
      type: "found",
      departures: writeDepartures(best!.curve, interval),
      least: best!.least,
    },
  };

  function answer(
    type: "blocked" | "none" | "undecided",
    list: readonly IWayPair[],
    { index, share, missing }: IWayMiss,
    reason: string,
  ): IAutoMovieStagingResult<AutoMoviePhysicsWaySearch.IFound> {
    return {
      success: true,
      value: {
        type,
        pair: list[index]!.pair.number,
        second: interval.start + (interval.end - interval.start) * share,
        missing,
        reason,
      },
    };
  }

  /** Without the declared way nothing can be measured from it. */
  function unread(
    { spent }: IWaySearch,
    share: number | null,
  ): IAutoMovieStagingResult<AutoMoviePhysicsWaySearch.IFound> {
    if (spent)
      return {
        success: false,
        value: null,
        errors: [clearanceFinding("AutoMoviePhysicsWaySearch.find", {
          kind: "budget",
          segments: ["most"],
          value: most,
          expected: `At least ${2 * WAY_INSTANTS + 1} poses`,
          reason: `At most ${most} poses may be placed, and the declared way alone is read at up to ${2 * WAY_INSTANTS + 1}.`,
          fix: "Allow more poses.",
        })],
      };
    return {
      success: false,
      value: null,
      errors: [clearanceFinding("AutoMoviePhysicsWaySearch.find", {
        kind: "conflict",
        segments: ["pose"],
        value: share,
        expected: "A pose of the declared way at every second of the interval",
        reason: `The declared way has no pose ${share === null ? "within the interval" : share === 0 ? "at its start" : "at its end"}, so nothing can be measured from it.`,
        fix: "Choose an interval over which the declared way has a pose.",
      })],
    };
  }
}

/** Breaches of the declared way beside which sides are tried, the deepest first. */
const SITES: number = 4;
