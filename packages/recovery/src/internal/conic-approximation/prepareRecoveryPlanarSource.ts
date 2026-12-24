import { AutoMovieGeometryBernsteinAlgebra64 } from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  IAutoMoviePiecewisePlanarCurveSource,
} from "@automovie/interface";

import type { IRecoveryPlanarSpan } from "./IRecoveryPlanarSpan";

/**
 * Read a detached sequence of adjacent projected spans. The piece on
 * the right owns an interior seam unless the caller requests its left jet.
 * The first and last endpoints each use their only incident chart.
 */
export function prepareRecoveryPlanarSource(
  spans: readonly IRecoveryPlanarSpan[],
  end: number,
  closed: boolean,
  breaks: readonly number[],
  knots: readonly number[],
): IAutoMoviePiecewisePlanarCurveSource {
  function read(
    t: number,
    order: number,
    side?: "left" | "right",
  ): AutoMovieVector2Tuple {
    if (t < 0 || t > end)
      throw new RangeError("Section query lies outside its saved phase domain.");
    if (order > 3) return [0, 0];
    let lo: number = 0;
    let hi: number = spans.length;
    while (lo + 1 < hi) {
      const mid: number = lo + Math.floor((hi - lo) / 2);
      const seam: number = spans[mid]!.start;
      if (t < seam || (side === "left" && t === seam)) hi = mid;
      else lo = mid;
    }
    const span: IRecoveryPlanarSpan = spans[lo]!;
    const stop: number = spans[lo + 1]?.start ?? end;
    const local: number = t === stop ? 1 : (t - span.start) / span.width;
    const x: number = AutoMovieGeometryBernsteinAlgebra64.scalar(
      span.u[order]!,
      local,
    );
    const y: number = AutoMovieGeometryBernsteinAlgebra64.scalar(
      span.v[order]!,
      local,
    );
    // Detects arithmetic overflow in Bernstein evaluation.
    if (Math.abs(x) === Infinity || Math.abs(y) === Infinity)
      throw new RangeError("Section evaluation exceeds the representable range.");
    return [x, y];
  }
  return {
    closed,
    domain: { start: 0, end },
    breaks,
    knots,
    degree: spans.reduce(
      (degree: number, span: IRecoveryPlanarSpan): number =>
        Math.max(degree, span.u[0]!.length - 1, span.v[0]!.length - 1),
      0,
    ),
    evaluate: (t: number): AutoMovieVector2Tuple => read(t, 0),
    derivative: read,
  };
}
