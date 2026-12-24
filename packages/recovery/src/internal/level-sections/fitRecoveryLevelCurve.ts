import type {
  AutoMovieCubicBezierControls3,
  AutoMovieVector3Tuple,
  IAutoMoviePolylineFit,
  IAutoMoviePolylineFitInput,
} from "@automovie/interface";

import { fitRecoveryBezierPolyline } from "../polyline-fitting/fitRecoveryBezierPolyline";

/**
 * Fit a curve in pieces between given points.
 *
 * Each piece is fitted alone and always in the same direction, so two curves
 * that share a piece share its coefficients exactly.
 *
 * @param input The curve, as for a fit in one piece.
 * @param breaks Places in the list of points where a piece ends. A closed curve
 *   needs at least one; an open curve ends a piece at both of its ends anyway.
 */
export function fitRecoveryLevelCurve(
  input: IAutoMoviePolylineFitInput,
  breaks: readonly number[],
): ReturnType<typeof fitRecoveryBezierPolyline> {
  const count: number = input.pointsMm.length;
  const corners: Set<number> = new Set(input.corners);
  const spans: AutoMovieCubicBezierControls3[] = [],
    phaseIntervals: number[] = [];
  let sampleMaximumMm: number = 0,
    polylineUpperEstimateMm: number = 0,
    toleranceMet: boolean = true,
    handleFallbacks: number = 0;
  const ends: readonly number[] = input.closed
    ? [...breaks, breaks[0]!]
    : [...new Set([0, ...breaks, count - 1])];
  for (const [k, end] of ends.slice(1).entries()) {
    const start: number = ends[k]!;
    const length: number = (end - start + count) % count || count;
    const run: number[] = Array.from(
      { length: length + 1 },
      (_: unknown, i: number): number => (start + i) % count,
    );
    const reversed: boolean = precedes(
      run.map(
        (i: number): Readonly<AutoMovieVector3Tuple> => input.pointsMm[i]!,
      ),
    );
    if (reversed) run.reverse();
    const fitted: ReturnType<typeof fitRecoveryBezierPolyline> = fitRecoveryBezierPolyline(
      {
        ...input,
        closed: false,
        pointsMm: run.map(
          (i: number): Readonly<AutoMovieVector3Tuple> => input.pointsMm[i]!,
        ),
        corners: run.flatMap((i: number, at: number): number[] =>
          at > 0 && at < run.length - 1 && corners.has(i) ? [at] : [],
        ),
        maxSpans: Math.max(1, input.maxSpans - spans.length),
      },
    );
    if (!fitted.success) return { ...fitted, value: null };
    const piece: IAutoMoviePolylineFit = fitted.value;
    const controls: AutoMovieCubicBezierControls3[] = [...piece.curve.spans],
      widths: number[] = [...piece.curve.phaseIntervals];
    if (reversed) {
      controls.reverse();
      widths.reverse();
    }
    for (const [a, b, c, d] of controls)
      spans.push(reversed ? [d, c, b, a] : [a, b, c, d]);
    phaseIntervals.push(...widths);
    sampleMaximumMm = Math.max(sampleMaximumMm, piece.sampleMaximumMm);
    polylineUpperEstimateMm =
      Math.max(polylineUpperEstimateMm, piece.polylineUpperEstimateMm);
    toleranceMet &&= piece.toleranceMet;
    handleFallbacks += piece.handleFallbacks;
  }
  return {
    success: true,
    value: {
      curve: {
        type: "cubicBezier",
        name: input.name,
        closed: input.closed,
        unit: "mm",
        phaseUnit: "mm",
        phaseIntervals,
        spans,
      },
      sampleMaximumMm,
      polylineUpperEstimateMm,
      toleranceMet,
      observationsPerSpan: count / spans.length,
      handleFallbacks,
    },
  };
}

/** Whether a run read backwards comes first in the order of its coordinates. */
function precedes(run: readonly Readonly<AutoMovieVector3Tuple>[]): boolean {
  for (let i: number = 0; i < run.length; i++)
    for (let axis: number = 0; axis < 3; axis++) {
      const forward: number = run[i]![axis]!,
        backward: number = run[run.length - 1 - i]![axis]!;
      if (forward !== backward) return backward < forward;
    }
  return false;
}
