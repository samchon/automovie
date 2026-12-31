import type { IFindingReport } from "../findings/IFindingReport";
import type { IFlightEstimate } from "./IFlightEstimate";

/**
 * Tell what an estimate leaves open of a flight that is given.
 *
 * Two step lengths that agree prove nothing. So a flight that is accepted by them alone warns, once for each report, and one
 * that may be off by more than counts as met is an error. Only whoever keeps the flight tells this, and nobody does for one that
 * was tried.
 *
 * @param number Of the body.
 * @param estimate `null` where nothing is left open.
 */
export function tellEstimate(
  report: IFindingReport,
  number: number,
  estimate: IFlightEstimate | null,
): void {
  if (!estimate) return;
  const { type, left, fineness } = estimate;
  if (left <= 1) {
    if (report.once("estimate"))
      report.tell(
        "undecided",
        [number],
        "a flight that is proved to keep within what counts as met",
        `Body ${number} is followed in steps, because its forces change, or because it goes along or through something. Two lengths of the steps agree within what counts as met, which does not prove that the flight does.`,
        "Take the flight as an estimate, or let the forces and what it touches stay the same.",
        [],
        "warning",
      );
    return;
  }
  // An error says more than that the flight is not proved.
  report.once("estimate");
  if (!report.once(type)) return;
  const value: number = left < Infinity ? left : Infinity;
  if (type === "drift")
    report.tell(
      "undecided",
      value,
      "a flight that keeps to its forces within what counts as met",
      `Forces that change on the way may carry body ${number} off the flight that is given by ${value.toPrecision(4)} times what counts as met. Shorter steps than ${fineness} of a picture are not tried.`,
      "Let the forces change more slowly, shorten the flight, or allow a greater error.",
    );
  else
    report.tell(
      "undecided",
      value,
      "a movement along what it touches within what counts as met",
      `Body ${number} may leave its true way on what it touches or goes through by ${value.toPrecision(4)} times what counts as met. Shorter steps than ${fineness} of a picture are not tried.`,
      "Shorten the flight, let what it moves on turn more slowly, or allow a greater error.",
    );
}
