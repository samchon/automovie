import type { IAutoMovieRecoveryCurveBundle } from "../contracts";

/** Require an addressable seam for each span in the declared phase unit. */
export function requireRecoveryCurvePhases(
  curve: IAutoMovieRecoveryCurveBundle.ICurve,
): void {
  if (curve.spans.length === 0 || curve.phaseIntervals.length !== curve.spans.length)
    throw new Error(
      "Cubic spans and their original positive phase widths are required",
    );
  let end: number = 0;
  for (const width of curve.phaseIntervals) {
    const next: number = end + width;
    // An overflowing sum or a width lost to rounding cannot address a seam.
    if (next > end && next !== Infinity) end = next;
    else
      throw new RangeError(
        "Cubic spans and their original positive phase widths are required to advance the phase",
      );
  }
}
