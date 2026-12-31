import { upperProduct } from "../clearance/upperProduct";
import type { IFindingReport } from "../findings/IFindingReport";
import type { IFlightCase } from "./IFlightCase";
import type { IFlown } from "./IFlown";
import { PROVED } from "./PROVED";
import { SHORTEST } from "./SHORTEST";
import { boundWalk } from "./boundWalk";
import { compareWalks } from "./compareWalks";
import { pointAllowance } from "./pointAllowance";
import { tellEstimate } from "./tellEstimate";

/**
 * Keep the steps on surfaces, through solids and behind them short enough for the error that they may have.
 *
 * A walk with such steps is followed again in half of them. Its error falls with the square of the step, so the
 * finer one misses by a third of the difference. How deep a step may cut a convex solid is bounded beside that and falls in the
 * same way. Where one of both is too much, it tells the share of a step that is needed, and the body is followed a last time.
 *
 * The difference is an estimate and no bound: each edge and each leaving is found to a share of a step only. So each walk
 * that is kept by it warns of that, and tells an error where more than counts as met may be left. A walk whose steps are
 * formulas is given as it is, with what was told of its free flight. So is the first one that `boundWalk` proves, and no further walk
 * is followed then.
 *
 * @param given The case with the steps of `flown`, and the report that takes the findings of the walk that is kept.
 * @param told The findings of `flown`. They are dropped when another walk is kept.
 * @param fly Follow the body from the same begin.
 * @param freeBound Drift already bounded for the free path of the first walk.
 */
export function keepSteps(
  given: IFlightCase,
  flown: IFlown,
  told: IFindingReport,
  fly: (given: IFlightCase) => IFlown,
  freeBound: number | null = null,
): { readonly flight: IFlown; readonly given: IFlightCase } {
  const { report, number, distance, near, fineness = 1 } = given;
  /** Whether all steps that depend on their length are bounded, with all that they lead to. */
  const isProved = (flight: IFlown): boolean => {
    if (flight.deep > near) return false;
    if (flight === flown && freeBound !== null && flight.missed !== undefined && !flight.stopped &&
        flight.free.length === flight.ways.length && !given.outside?.limits.some(({ type }) => type === "parts"))
      return freeBound * distance <= PROVED * near && upperProduct(freeBound, pointAllowance(given)) < flight.missed;
    return boundWalk(given, flight) * distance <= PROVED * near;
  };
  if (!flown.stepped || isProved(flown)) {
    report.join(told);
    return { flight: flown, given };
  }
  /** Follow in steps of a share, and estimate the error from a walk with other ones. */
  const follow = (share: number, before: IFlown, longer: number): IWalk => {
    given.work?.debit("renewals");
    const own: IFlightCase = { ...given, report: report.open(), fineness: share };
    const flight: IFlown = fly(own);
    const ratio: number = longer / share;
    return { own, flight, error: compareWalks(given, before, flight) / (ratio * ratio - 1) };
  };
  const half: number = fineness / 2;
  let walk: IWalk = follow(half, flown, fineness);
  // A depth does not add up from step to step, so it may take all that counts as met.
  const excess: number = Math.max(walk.error, walk.flight.deep / near);
  let holds: boolean = isProved(walk.flight);
  if (!holds && excess > 1 && half > SHORTEST) {
    const share: number = half * SAFE * Math.sqrt(1 / excess);
    walk = follow(share > SHORTEST ? share : SHORTEST, walk.flight, half);
    holds = isProved(walk.flight);
  }
  const { own, flight, error } = walk;
  report.join(own.report);
  if (!holds)
    tellEstimate(report, number, {
      type: "steps",
      left: Math.max((error * distance) / near, flight.deep / near),
      fineness: own.fineness!,
    });
  return { flight, given: { ...own, report } };
}

/** Share of the step that would just do. Its square leaves a fifth of the error for what the estimate leaves out. */
const SAFE: number = 0.9;

/** A walk and how far it may be off, as a multiple of `distance` or `angle`. */
interface IWalk {
  readonly own: IFlightCase;
  readonly flight: IFlown;
  readonly error: number;
}
