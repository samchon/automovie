import {
  AutoMovieGeometryBernsteinAlgebra64,
  AutoMovieGeometryBernsteinSubdivision64,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { IRecoveryCurveSpan } from "./IRecoveryCurveSpan";
import type { IRecoveryCurveSpans } from "./IRecoveryCurveSpans";

/**
 * Read a planar source curve as polynomials between its supports.
 *
 * Each interval is the two-point Hermite interpolant of the source's one-sided
 * derivatives. With a declared degree the interpolant has that degree and is the
 * source itself. Without one it is a quintic from positions and two derivatives.
 * Its distance to the source is then measured at the middle, where the error of
 * a smooth source is largest, and at the middles of both halves, which a finer
 * interval reads anyway.
 *
 * @param observe The source position, or its derivative of an order at a side.
 * @param support The increasing ends of the source intervals.
 * @param degree The declared polynomial degree of every interval.
 */
export function createRecoveryCurveSpans(
  observe: (
    t: number,
    order?: 1 | 2 | 3 | 4 | 5,
    side?: "left" | "right",
  ) => Readonly<AutoMovieVector2Tuple>,
  support: readonly number[],
  degree: number | undefined,
): IRecoveryCurveSpans {
  const ends: number[] = [...support];
  const known: (IRecoveryCurveSpan | undefined)[] = new Array<undefined>(support.length - 1).fill(
    undefined,
  );
  const n: number = degree === undefined ? 5 : Math.max(1, degree);
  // The binomial rows up to the most derivatives that one end of an interval gives.
  const binomials: number[][] = Array.from(
    { length: Math.ceil((n + 1) / 2) },
    (_: unknown, k: number): number[] =>
      Array.from({ length: k + 1 }, (_: unknown, j: number): number =>
        AutoMovieGeometryBernsteinAlgebra64.choose(k, j),
      ),
  );

  /** The interval that contains `t`; at a support, the one that starts there. */
  function find(t: number): number {
    let low: number = 0,
      high: number = known.length;
    while (low + 1 < high) {
      const middle: number = (low + high) >>> 1;
      if (ends[middle]! <= t) low = middle;
      else high = middle;
    }
    return low;
  }

  function read(at: number): IRecoveryCurveSpan {
    const found: IRecoveryCurveSpan | undefined = known[at];
    if (found !== undefined) return found;
    const start: number = ends[at]!,
      end: number = ends[at + 1]!,
      width: number = end - start;
    const nets: [number[], number[]] = [
      new Array<number>(n + 1).fill(0),
      new Array<number>(n + 1).fill(0),
    ];
    // The first half of the coefficients follows from the derivatives at the
    // start, the other half from those at the end.
    for (const [t, side, count] of [
      [start, "right", Math.ceil((n + 1) / 2)],
      [end, "left", Math.floor((n + 1) / 2)],
    ] as const) {
      const differences: Readonly<AutoMovieVector2Tuple>[] = [];
      let factor: number = 1;
      for (let order: number = 0; order < count; order++) {
        const value: Readonly<AutoMovieVector2Tuple> =
          order === 0
            ? observe(t)
            : observe(t, order as 1 | 2 | 3 | 4 | 5, side);
        differences.push([value[0] * factor, value[1] * factor]);
        factor *= ((side === "right" ? 1 : -1) * width) / (n - order);
      }
      for (let k: number = 0; k < count; k++)
        for (let j: number = 0; j <= k; j++) {
          const choose: number = binomials[k]![j]!;
          for (const axis of [0, 1] as const) {
            const place: number = side === "right" ? k : n - k;
            nets[axis][place] =
              nets[axis][place]! + choose * differences[j]![axis];
          }
        }
    }
    const span: IRecoveryCurveSpan = {
      start,
      end,
      x: nets[0],
      y: nets[1],
      residual: 0,
    };
    if (degree === undefined)
      for (const part of [1 / 2, 1 / 4, 3 / 4]) {
        const p: Readonly<AutoMovieVector2Tuple> = observe(
          start + part * width,
        );
        span.residual = Math.max(
          span.residual,
          AutoMovieGeometryMath.hypot(
            p[0] - AutoMovieGeometryBernsteinAlgebra64.scalar(span.x, part),
            p[1] - AutoMovieGeometryBernsteinAlgebra64.scalar(span.y, part),
          ),
        );
      }
    known[at] = span;
    return span;
  }

  return {
    between: (a: number, b: number): IRecoveryCurveSpan[] => {
      const spans: IRecoveryCurveSpan[] = [];
      for (let at: number = find(a); at < known.length && ends[at]! < b; at++) {
        const span: IRecoveryCurveSpan = read(at);
        const start: number = Math.max(a, span.start),
          end: number = Math.min(b, span.end);
        if (start === span.start && end === span.end) {
          spans.push(span);
          continue;
        }
        const from: number = (start - span.start) / (span.end - span.start),
          to: number = (end - span.start) / (span.end - span.start);
        spans.push({
          start,
          end,
          x: AutoMovieGeometryBernsteinSubdivision64.restrictS(span.x, from, to),
          y: AutoMovieGeometryBernsteinSubdivision64.restrictS(span.y, from, to),
          residual: span.residual,
        });
      }
      return spans;
    },
    refine: (t: number): boolean => {
      const at: number = find(t);
      const middle: number = (ends[at]! + ends[at + 1]!) / 2;
      if (middle <= ends[at]! || middle >= ends[at + 1]!) return false;
      ends.splice(at + 1, 0, middle);
      known.splice(at, 1, undefined, undefined);
      return true;
    },
  };
}
