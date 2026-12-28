import {
  AutoMovieGeometryBernsteinSubdivision64,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  IAutoMovieRegisteredPlanarCurvePieceConic,
} from "@automovie/interface";

import { crossRecoveryConicDirections } from "../conic-approximation/crossRecoveryConicDirections";
import type { IRecoveryCurveSpan } from "./IRecoveryCurveSpan";
import type { IRecoveryErrorCell } from "./IRecoveryErrorCell";
import type { IRecoveryErrorVerdict } from "./IRecoveryErrorVerdict";
import { decideRecoveryCurveError } from "./decideRecoveryCurveError";

/**
 * Decide whether a conic piece stays within a tolerance of its source, in both
 * directions.
 *
 * Source points are paired with their nearest points on the conic. Between two
 * pairs, each of the two arcs lies in the hull of its control points, and so
 * within the largest distance of these points from the arc's own chord. The arcs
 * are then nowhere farther apart than the farther pair and both distances
 * together, which approaches the error with the square of the interval. The bound
 * holds up to binary64 rounding.
 *
 * The rays from the apex order the source along the conic. A source that leaves
 * the control triangle or runs back over these rays is rejected.
 */
export function decideRecoveryConicError(
  piece: IAutoMovieRegisteredPlanarCurvePieceConic,
  spans: readonly IRecoveryCurveSpan[],
  toleranceMm: number,
): IRecoveryErrorVerdict {
  const [p, apex, q] = piece.controls;
  const x: Readonly<AutoMovieVector2Tuple> = [apex[0] - p[0], apex[1] - p[1]];
  const y: Readonly<AutoMovieVector2Tuple> = [q[0] - p[0], q[1] - p[1]];
  const area: number = crossRecoveryConicDirections(x, y);

  /** The conic parameter on the apex ray of a point, or null off the triangle. */
  function radial(t: number, px: number, py: number): number | null {
    if (t === piece.domain[0]) return 0;
    if (t === piece.domain[1]) return 1;
    const delta: Readonly<AutoMovieVector2Tuple> = [px - p[0], py - p[1]];
    if (area === 0) {
      const length: number = y[0] * y[0] + y[1] * y[1];
      return length === 0 ? null : (delta[0] * y[0] + delta[1] * y[1]) / length;
    }
    const b1: number = crossRecoveryConicDirections(delta, y) / area;
    const b2: number = crossRecoveryConicDirections(x, delta) / area;
    const b0: number = 1 - b1 - b2;
    return b0 < 0 || b2 < 0 || b0 + b2 === 0
      ? null
      : Math.sqrt(b2) / (Math.sqrt(b0) + Math.sqrt(b2));
  }

  /**
   * The conic parameter nearest to a point, within a range. Gauss-Newton steps
   * from the apex ray run until a step no longer gets smaller. Every parameter in
   * the range gives a true bound; the nearest one gives the lowest.
   */
  function project(
    t: number,
    u: number,
    px: number,
    py: number,
    from: number,
    to: number,
  ): number {
    if (t === piece.domain[0] || t === piece.domain[1]) return u;
    let last: number = Infinity;
    const stopCurveMm: number = toleranceMm / 10;
    for (let iter: number = 0; iter < MAX_PROJECT_STEPS; ++iter) {
      const w0: number = (1 - u) * (1 - u),
        w1: number = 2 * piece.weight * u * (1 - u),
        w2: number = u * u,
        whole: number = w0 + w1 + w2;
      const d0: number = 2 * (u - 1),
        d1: number = 2 * piece.weight * (1 - 2 * u),
        d2: number = 2 * u,
        change: number = d0 + d1 + d2;
      let along: number = 0,
        square: number = 0;
      for (const [axis, value] of [px, py].entries()) {
        const at: number = (w0 * p[axis]! +
          w1 * apex[axis]! +
          w2 * q[axis]!) /
          whole;
        const speed: number = (d0 * p[axis]! + d1 * apex[axis]! + d2 * q[axis]! -
          at * change) /
          whole;
        along += (value - at) * speed;
        square += speed * speed;
      }
      if (square <= 0) break;
      const step: number = along / square;
      const absStep: number = Math.abs(step);
      if (absStep < last) {
        last = absStep;
        u += step;
        if (absStep * Math.sqrt(square) <= stopCurveMm) break;
      } else break;
    }
    return Math.min(to, Math.max(from, u));
  }

  function cell(part: IConicErrorPart): IConicErrorCell {
    const c: Readonly<AutoMovieVector2Tuple>[] = part.w.map(
      (w: number, i: number): Readonly<AutoMovieVector2Tuple> => [
        part.cx[i]! / w,
        part.cy[i]! / w,
      ],
    );
    const s: Readonly<AutoMovieVector2Tuple>[] = part.x.map(
      (value: number, i: number): Readonly<AutoMovieVector2Tuple> => [
        value,
        part.y[i]!,
      ],
    );
    const sample: number = Math.max(
      separate(s[0]!, c[0]!),
      separate(s.at(-1)!, c.at(-1)!),
    );
    return {
      ...part,
      sample,
      bound: sample + measureRecoveryChordDepth(s) + measureRecoveryChordDepth(c),
    };
  }

  const cells: IConicErrorCell[] = [];
  let previous: number = 0,
    ray: number = 0;
  for (const span of spans) {
    const px: number = span.x.at(-1)!,
      py: number = span.y.at(-1)!;
    const turned: number | null = radial(span.end, px, py);
    if (turned === null || turned < ray || turned > 1)
      return { accepted: false, sample: Infinity, bound: 0, coarse: [] };
    const next: number = project(span.end, turned, px, py, previous, 1);
    const w: number[] = [1, piece.weight, 1];
    cells.push(
      cell({
        start: span.start,
        end: span.end,
        residual: span.residual,
        x: span.x,
        y: span.y,
        from: previous,
        to: next,
        rays: [ray, turned],
        cx: AutoMovieGeometryBernsteinSubdivision64.restrictS(
          w.map(
            (weight: number, i: number): number => weight * piece.controls[i]![0],
          ),
          previous,
          next,
        ),
        cy: AutoMovieGeometryBernsteinSubdivision64.restrictS(
          w.map(
            (weight: number, i: number): number => weight * piece.controls[i]![1],
          ),
          previous,
          next,
        ),
        w: AutoMovieGeometryBernsteinSubdivision64.restrictS(w, previous, next),
      }),
    );
    previous = next;
    ray = turned;
  }
  return decideRecoveryCurveError(
    cells,
    toleranceMm,
    (
      whole: IConicErrorCell,
      middle: number,
    ): [IConicErrorCell, IConicErrorCell] | null => {
      const [x0, x1]: [number[], number[]] = AutoMovieGeometryBernsteinSubdivision64.splitS(
        whole.x,
        0.5,
      );
      const [y0, y1]: [number[], number[]] = AutoMovieGeometryBernsteinSubdivision64.splitS(
        whole.y,
        0.5,
      );
      const turned: number | null = radial(middle, x1[0]!, y1[0]!);
      if (turned === null || turned < whole.rays[0] || turned > whole.rays[1])
        return null;
      const u: number = project(
        middle,
        turned,
        x1[0]!,
        y1[0]!,
        whole.from,
        whole.to,
      );
      const part: number = whole.to === whole.from
        ? 0.5
        : (u - whole.from) / (whole.to - whole.from);
      const [cx0, cx1]: [number[], number[]] = AutoMovieGeometryBernsteinSubdivision64.splitS(
        whole.cx,
        part,
      );
      const [cy0, cy1]: [number[], number[]] = AutoMovieGeometryBernsteinSubdivision64.splitS(
        whole.cy,
        part,
      );
      const [w0, w1]: [number[], number[]] = AutoMovieGeometryBernsteinSubdivision64.splitS(
        whole.w,
        part,
      );
      const { residual } = whole;
      return [
        cell({
          start: whole.start,
          end: middle,
          residual,
          x: x0,
          y: y0,
          from: whole.from,
          to: u,
          rays: [whole.rays[0], turned],
          cx: cx0,
          cy: cy0,
          w: w0,
        }),
        cell({
          start: middle,
          end: whole.end,
          residual,
          x: x1,
          y: y1,
          from: u,
          to: whole.to,
          rays: [turned, whole.rays[1]],
          cx: cx1,
          cy: cy1,
          w: w1,
        }),
      ];
    },
  );
}

function separate(
  a: Readonly<AutoMovieVector2Tuple>,
  b: Readonly<AutoMovieVector2Tuple>,
): number {
  return AutoMovieGeometryMath.hypot(a[0] - b[0], a[1] - b[1]);
}

/** The largest distance of control points from the segment between the ends. */
function measureRecoveryChordDepth(
  points: readonly Readonly<AutoMovieVector2Tuple>[],
): number {
  const a: Readonly<AutoMovieVector2Tuple> = points[0]!,
    b: Readonly<AutoMovieVector2Tuple> = points.at(-1)!;
  const x: number = b[0] - a[0],
    y: number = b[1] - a[1],
    square: number = x * x + y * y;
  let depth: number = 0;
  for (const point of points.slice(1, -1)) {
    const along: number =
      square === 0
        ? 0
        : Math.min(
            1,
            Math.max(
              0,
              ((point[0] - a[0]) * x + (point[1] - a[1]) * y) / square,
            ),
          );
    depth =
      Math.max(depth, AutoMovieGeometryMath.hypot(point[0] - a[0] - along * x, point[1] - a[1] - along * y));
  }
  return depth;
}

/** A source polynomial with the conic arc between its paired ends. */
interface IConicErrorPart {
  start: number;
  end: number;
  residual: number;
  x: number[];
  y: number[];
  from: number;
  to: number;
  rays: [number, number];
  cx: number[];
  cy: number[];
  w: number[];
}

interface IConicErrorCell extends IConicErrorPart, IRecoveryErrorCell {}

/** Cap Gauss-Newton projection steps per conic sample. */
const MAX_PROJECT_STEPS: number = 8;
