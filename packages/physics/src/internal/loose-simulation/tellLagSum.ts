import type { IFindingReport } from "../findings/IFindingReport";

/**
 * Tell that the errors of all steps of a request are not proved to stay within the tolerance together.
 *
 * @param start Second at which the request begins.
 * @param end Second up to which `metres` counts.
 * @param metres The greatest bound of their sum, or `Infinity` where nothing bounds it from `end` on.
 * @param isPushed Whether a solid is why nothing does.
 */
export function tellLagSum(
  report: IFindingReport,
  start: number,
  end: number,
  metres: number,
  distance: number,
  isPushed: boolean,
): void {
  report.tell(
    "undecided",
    metres === Infinity ? [start, end] : [start, end, metres],
    `steps whose errors are proved to stay within ${distance} metres together`,
    metres < Infinity
      ? `From second ${start} on the errors of all steps are only proved to add up to less than ${metres} metres, by second ${end}.`
      : isPushed
        ? `At second ${end} a solid changes the way of a point, and nothing bounds what the errors of all steps add up to from there on.`
        : `From second ${end} on nothing bounds what the errors of all steps add up to.`,
    "Let the parts be simulated where their exact way counts.",
    [],
    "warning",
  );
}
