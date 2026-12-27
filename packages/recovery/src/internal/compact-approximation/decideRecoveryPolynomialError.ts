import {
  AutoMovieGeometryBernsteinAlgebra64,
  AutoMovieGeometryBernsteinSubdivision64,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { IAutoMovieRegisteredPlanarCurvePiecePolynomial } from "@automovie/interface";

import type { IRecoveryCurveSpan } from "./IRecoveryCurveSpan";
import type { IRecoveryErrorCell } from "./IRecoveryErrorCell";
import type { IRecoveryErrorVerdict } from "./IRecoveryErrorVerdict";
import { decideRecoveryCurveError } from "./decideRecoveryCurveError";

/**
 * Decide whether a polynomial piece stays within a tolerance of its source.
 *
 * The difference of source and piece at equal parameters is itself a polynomial.
 * Its values lie in the convex hull of its Bernstein coefficients, so the
 * longest coefficient bounds the error, and the bound approaches the error with
 * the square of the interval. The bound holds up to binary64 rounding.
 */
export function decideRecoveryPolynomialError(
  piece: IAutoMovieRegisteredPlanarCurvePiecePolynomial,
  spans: readonly IRecoveryCurveSpan[],
  toleranceMm: number,
): IRecoveryErrorVerdict {
  const [a, b] = piece.domain;
  function cell(
    start: number,
    end: number,
    x: number[],
    y: number[],
    residual: number,
  ): IPolynomialErrorCell {
    const lengths: number[] = x.map((value: number, i: number): number =>
      AutoMovieGeometryMath.hypot(value, y[i]!),
    );
    return {
      start,
      end,
      x,
      y,
      residual,
      sample: Math.max(lengths[0]!, lengths.at(-1)!),
      bound: Math.max(...lengths),
    };
  }
  function subtract(
    span: IRecoveryCurveSpan,
    net: readonly number[],
    axis: 0 | 1,
  ): number[] {
    const part: number[] = AutoMovieGeometryBernsteinSubdivision64.restrictS(
      piece.controls.map(
        (control: Readonly<[number, number]>): number => control[axis],
      ),
      (span.start - a) / (b - a),
      (span.end - a) / (b - a),
    );
    return AutoMovieGeometryBernsteinAlgebra64.addS(net, part, -1);
  }
  return decideRecoveryCurveError(
    spans.map((span: IRecoveryCurveSpan): IPolynomialErrorCell =>
      cell(
        span.start,
        span.end,
        subtract(span, span.x, 0),
        subtract(span, span.y, 1),
        span.residual,
      ),
    ),
    toleranceMm,
    (
      whole: IPolynomialErrorCell,
      middle: number,
    ): [IPolynomialErrorCell, IPolynomialErrorCell] => {
      const [x0, x1]: [number[], number[]] = AutoMovieGeometryBernsteinSubdivision64.splitS(
        whole.x,
        0.5,
      );
      const [y0, y1]: [number[], number[]] = AutoMovieGeometryBernsteinSubdivision64.splitS(
        whole.y,
        0.5,
      );
      return [
        cell(whole.start, middle, x0, y0, whole.residual),
        cell(middle, whole.end, x1, y1, whole.residual),
      ];
    },
  );
}

/** The difference polynomial on one part. */
interface IPolynomialErrorCell extends IRecoveryErrorCell {
  x: number[];
  y: number[];
}
