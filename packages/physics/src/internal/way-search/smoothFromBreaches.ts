import type { IWayCondition } from "./IWayCondition";
import type { IWayCurve } from "./IWayCurve";
import type { IWayFound } from "./IWayFound";
import type { IWayScan } from "./IWayScan";
import type { IWaySearch } from "./IWaySearch";
import { WAY_ROUNDS } from "./WAY_ROUNDS";
import { conditionOfBreach } from "./conditionOfBreach";
import { readRoom } from "./readRoom";
import { scanWay } from "./scanWay";
import { solveLeastCurve } from "./solveLeastCurve";

/**
 * Lay the least departure that meets the given conditions, and add one at the deepest
 * place of every breach that is left, until none is.
 *
 * @reference Schulman, Duan, Ho, Lee, Awwal, Bradlow, Pan, Patil, Goldberg, Abbeel
 *   (2014), Motion planning with sequential convex optimization and convex collision
 *   checking, International Journal of Robotics Research 33(9), 1251-1270.
 * @param known What was read of the way without a departure, where no condition is given.
 * @param dearest Measure at which it ends. A further condition never makes a way cheaper.
 * @returns `null` when these conditions lead nowhere, or to no cheaper way.
 */
export function smoothFromBreaches(
  search: IWaySearch,
  given: readonly IWayCondition[],
  known: IWayScan | null,
  dearest: number,
): IWayFound | null {
  const conditions: IWayCondition[] = [...given];
  for (let round: number = 0; round < WAY_ROUNDS; ++round) {
    const curve: IWayCurve | null = solveLeastCurve(conditions, search.ease);
    if (curve === null || curve.measure >= dearest) return null;
    const steps: IWayScan | null = round === 0 && known !== null
      ? known
      : scanWay(search, curve, false);
    if (steps === null) return null;
    const between: IWayScan | null = isClean(steps)
      ? scanWay(search, curve, true)
      : null;
    if (between === null && isClean(steps)) return null;
    if (between !== null && isClean(between))
      return { curve, least: Math.min(steps.least, between.least) };
    const scan: IWayScan = between ?? steps;
    for (const breach of scan.breaches) {
      const condition: IWayCondition | null = conditionOfBreach(
        search,
        curve,
        breach,
      );
      if (condition === null) return null;
      conditions.push(condition);
    }
    for (const { freedom, side, share } of scan.limits) {
      const bound: number = readRoom(search, share)[2 * freedom +
        (side === 1 ? 0 : 1)]!;
      const slope: Float64Array = new Float64Array(search.ease.length);
      slope[freedom] = side;
      conditions.push({ share, slope, least: side * bound * (1 - INSIDE) });
    }
  }
  return null;

  function isClean({ breaches, limits }: IWayScan): boolean {
    return breaches.length + limits.length === 0;
  }
}

/** Share of its room by which a freedom is held inside a bound that it passed. */
const INSIDE: number = 1e-3;
