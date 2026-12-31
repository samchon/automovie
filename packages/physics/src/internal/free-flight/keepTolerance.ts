import type { IFindingReport } from "../findings/IFindingReport";
import type { IFlightAim } from "./IFlightAim";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightEstimate } from "./IFlightEstimate";
import type { IFlightSpan } from "./IFlightSpan";
import { SHORTEST } from "./SHORTEST";
import { estimateDrift } from "./estimateDrift";
import { judgeDrift } from "./judgeDrift";

/**
 * Follow a body under changing forces in steps that are short enough for the error that it may have.
 *
 * It is followed from picture to picture first. Where that drifts too far, the drift tells the share of a step that
 * is needed, because it falls with the square of the step, and the body is followed once more.
 *
 * Without such forces it is followed once, and nothing is measured. Nor is it where they are proved to stay the same along
 * each step. In all other cases the drift is an estimate. Where nothing bounds the flight that is kept, the estimate comes with
 * it. Whoever keeps the flight tells that by `tellEstimate`, because a flight that is only tried must leave nothing behind.
 *
 * @param fly Follow the body. Its findings are dropped when it is followed again.
 * @param trail The free flight that is measured, or no movements when there is none or it was measured before.
 * @param observe Take the bounds inside each step of the kept flight, for an event such as its return.
 * @returns What was followed last, the case with the steps that it took, and what stays open of its drift.
 */
export function keepTolerance<Flight>(
  given: IFlightCase,
  fly: (given: IFlightCase) => Flight,
  trail: (flight: Flight) => Pick<IFlightAim, "state" | "sway" | "ways">,
  observe?: (flight: Flight, span: IFlightSpan) => void,
): {
  readonly flight: Flight;
  readonly given: IFlightCase;
  readonly estimate: IFlightEstimate | null;
  /** Drift of the measured free path, or null when the caller has already measured it. */
  readonly bound: number | null;
} {
  const { report, fineness = 1 } = given;
  if (!given.outside) return { flight: fly(given), given, estimate: null, bound: 0 };
  /** The drift as a multiple of the share of the error that it may take, or `null` where nothing is estimated. */
  const measure = (one: IFlightCase, { state, sway, ways }: ReturnType<typeof trail>): number | null =>
    ways && estimateDrift({ ...one, sway }, state, ways);
  const told: IFindingReport = report.open();
  let flight: Flight = fly({ ...given, report: told });
  let path = trail(flight);
  let drift: number | null = measure(given, path);
  let own: IFlightCase = given;
  if (drift === null || drift <= 1 || fineness <= SHORTEST) report.join(told);
  else {
    const share: number = fineness * SAFE * Math.sqrt(1 / drift);
    // A flight that overflows has no drift that a number tells, and takes the shortest steps.
    own = { ...given, fineness: share > SHORTEST ? share : SHORTEST };
    given.work?.debit("renewals");
    flight = fly(own);
    path = trail(flight);
    drift = measure(own, path);
  }
  const { sway, ways } = path;
  const proof = ways && judgeDrift({ ...own, sway }, ways, drift, observe && ((span) => observe(flight, span)));
  return { flight, given: own, estimate: proof?.estimate ?? null, bound: proof?.bound ?? null };
}

/** Share of the step that would just do. Its square leaves a fifth of the error for what the estimate leaves out. */
const SAFE: number = 0.9;
