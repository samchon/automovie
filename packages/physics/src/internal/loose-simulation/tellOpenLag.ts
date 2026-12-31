import type { IFindingReport } from "../findings/IFindingReport";

/**
 * Tell once that a step of the lag is not proved to stay within the tolerance of its law.
 *
 * @param metres The bound of its error, or `Infinity` where nothing bounds it.
 * @returns Whether it was told, which happens for the first such step alone.
 */
export function tellOpenLag(
  report: IFindingReport,
  start: number,
  end: number,
  metres: number,
  distance: number,
): boolean {
  if (!report.once("lag/open")) return false;
  report.tell(
    "undecided",
    [start, end],
    `a step that is proved to stay within ${distance} metres of its law`,
    metres === Infinity
      ? `Between seconds ${start} and ${end} nothing bounds how fast what pulls at the loose parts changes, so the error of the lag is only estimated there.`
      : `Between seconds ${start} and ${end} the error of the lag is only proved to grow by less than ${metres} metres in one step.`,
    "Give what holds the parts and what pulls at them movements that are known and smooth, or let the parts be simulated.",
    [],
    "warning",
  );
  return true;
}
