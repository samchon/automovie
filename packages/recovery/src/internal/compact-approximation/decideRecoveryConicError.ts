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

  /**
   * Outward-certified check that the polynomial source `S(s) = (x(s), y(s))`
   * stays inside the conic's apex cone (`b0 >= 0`, `b2 >= 0`, `b0 + b2 > 0`)
   * and advances monotonically along apex rays across `[0, 1]`. Any undecided
   * sign or degenerate triangle falls back to chord-bound subdivision.
   */
  function monotoneInApexCone(
    sx: readonly number[],
    sy: readonly number[],
  ): boolean {
    const degree: number = sx.length - 1;
    if (degree < 1 || degree > 12) return false;
    if (area === 0) {
      const yLenSq: number = y[0] * y[0] + y[1] * y[1];
      if (yLenSq <= 0) return false;
      const yErr: number = 8 * Number.EPSILON * yLenSq;
      for (let j: number = 0; j <= degree; ++j) {
        const dx: number = sx[j]! - p[0];
        const dy: number = sy[j]! - p[1];
        const dot: number = dx * y[0] + dy * y[1];
        const dotErr: number =
          8 * Number.EPSILON * (Math.abs(dx * y[0]) + Math.abs(dy * y[1]));
        const atStart: boolean = j === 0 && sx[0] === p[0] && sy[0] === p[1];
        const atEnd: boolean = j === degree && sx[degree] === q[0] && sy[degree] === q[1];
        if (!atStart && dot - dotErr < 0) return false;
        if (!atEnd && dot + dotErr > yLenSq - yErr) return false;
      }
      for (let j: number = 0; j < degree; ++j) {
        const dx: number = sx[j + 1]! - sx[j]!;
        const dy: number = sy[j + 1]! - sy[j]!;
        const step: number = dx * y[0] + dy * y[1];
        const stepErr: number =
          16 *
          Number.EPSILON *
          ((Math.abs(sx[j + 1]!) + Math.abs(sx[j]!)) * Math.abs(y[0]) +
            (Math.abs(sy[j + 1]!) + Math.abs(sy[j]!)) * Math.abs(y[1]));
        if (step <= stepErr) return false;
      }
      return true;
    }
    const errArea: number =
      8 *
      Number.EPSILON *
      (Math.abs(x[0] * y[1]) +
        Math.abs(x[1] * y[0]) +
        (Math.abs(apex[0]) + Math.abs(p[0])) * Math.abs(y[1]) +
        (Math.abs(apex[1]) + Math.abs(p[1])) * Math.abs(y[0]) +
        (Math.abs(q[0]) + Math.abs(p[0])) * Math.abs(x[1]) +
        (Math.abs(q[1]) + Math.abs(p[1])) * Math.abs(x[0]));
    const absArea: number = Math.abs(area);
    if (absArea <= 4 * errArea) return false;
    const invAreaLo: number = 1 / (absArea - errArea);
    const b0: number[] = new Array<number>(degree + 1);
    const b2: number[] = new Array<number>(degree + 1);
    const b0Err: number[] = new Array<number>(degree + 1);
    const b2Err: number[] = new Array<number>(degree + 1);
    for (let j: number = 0; j <= degree; ++j) {
      const xj: number = sx[j]!;
      const yj: number = sy[j]!;
      if (xj === p[0] && yj === p[1]) {
        b0[j] = 1;
        b2[j] = 0;
        b0Err[j] = 0;
        b2Err[j] = 0;
        continue;
      }
      if (xj === q[0] && yj === q[1]) {
        b0[j] = 0;
        b2[j] = 1;
        b0Err[j] = 0;
        b2Err[j] = 0;
        continue;
      }
      if (xj === apex[0] && yj === apex[1]) {
        b0[j] = 0;
        b2[j] = 0;
        b0Err[j] = 0;
        b2Err[j] = 0;
        continue;
      }
      const dx: number = xj - p[0];
      const dy: number = yj - p[1];
      const det1: number = crossRecoveryConicDirections([dx, dy], y);
      const det2: number = crossRecoveryConicDirections(x, [dx, dy]);
      const err1: number =
        8 *
        Number.EPSILON *
        (Math.abs(dx * y[1]) +
          Math.abs(dy * y[0]) +
          (Math.abs(xj) + Math.abs(p[0])) * Math.abs(y[1]) +
          (Math.abs(yj) + Math.abs(p[1])) * Math.abs(y[0]));
      const err2: number =
        8 *
        Number.EPSILON *
        (Math.abs(x[0] * dy) +
          Math.abs(x[1] * dx) +
          Math.abs(x[0]) * (Math.abs(yj) + Math.abs(p[1])) +
          Math.abs(x[1]) * (Math.abs(xj) + Math.abs(p[0])));
      const v1: number = det1 / area;
      const v2: number = det2 / area;
      const v0: number = 1 - v1 - v2;
      const e1: number =
        (err1 + Math.abs(v1) * errArea) * invAreaLo +
        4 * Number.EPSILON * Math.abs(v1);
      const e2: number =
        (err2 + Math.abs(v2) * errArea) * invAreaLo +
        4 * Number.EPSILON * Math.abs(v2);
      const e0: number =
        e1 + e2 + 4 * Number.EPSILON * (1 + Math.abs(v1) + Math.abs(v2));
      if (v0 - e0 < 0 || v2 - e2 < 0) return false;
      b0[j] = v0;
      b2[j] = v2;
      b0Err[j] = e0;
      b2Err[j] = e2;
    }
    // Endpoint positivity guarantees b0(s) + b2(s) > 0 everywhere on [0, 1].
    if (
      b0[0]! - b0Err[0]! + (b2[0]! - b2Err[0]!) <= 0 ||
      b0[degree]! - b0Err[degree]! + (b2[degree]! - b2Err[degree]!) <= 0
    )
      return false;
    // Outward-certified Bernstein coefficients of (b2' * b0 - b0' * b2) / d.
    const prodDegree: number = 2 * degree - 1;
    let hasStrictPositive: boolean = false;
    for (let k: number = 0; k <= prodDegree; ++k) {
      let sum: number = 0;
      let errSum: number = 0;
      let mag: number = 0;
      const rMin: number = Math.max(0, k - degree);
      const rMax: number = Math.min(degree - 1, k);
      for (let r: number = rMin; r <= rMax; ++r) {
        const j: number = k - r;
        const c: number = binomial(degree - 1, r) * binomial(degree, j);
        const db2: number = b2[r + 1]! - b2[r]!;
        const db0: number = b0[r + 1]! - b0[r]!;
        const eDb2: number =
          b2Err[r + 1]! +
          b2Err[r]! +
          2 * Number.EPSILON * (Math.abs(b2[r + 1]!) + Math.abs(b2[r]!));
        const eDb0: number =
          b0Err[r + 1]! +
          b0Err[r]! +
          2 * Number.EPSILON * (Math.abs(b0[r + 1]!) + Math.abs(b0[r]!));
        const b0j: number = b0[j]!;
        const b2j: number = b2[j]!;
        const termA: number = db2 * b0j;
        const termB: number = db0 * b2j;
        const exactZeroTerm: boolean =
          b0Err[j] === 0 &&
          b2Err[j] === 0 &&
          b0Err[r] === 0 &&
          b0Err[r + 1] === 0 &&
          b2Err[r] === 0 &&
          b2Err[r + 1] === 0 &&
          termA === 0 &&
          termB === 0;
        sum += c * (termA - termB);
        if (!exactZeroTerm) {
          const eTermA: number =
            eDb2 * (Math.abs(b0j) + b0Err[j]!) + Math.abs(db2) * b0Err[j]!;
          const eTermB: number =
            eDb0 * (Math.abs(b2j) + b2Err[j]!) + Math.abs(db0) * b2Err[j]!;
          errSum += c * (eTermA + eTermB);
          mag += c * (Math.abs(termA) + Math.abs(termB));
        }
      }
      const totalErr: number = errSum + 16 * Number.EPSILON * mag;
      if (sum < totalErr) return false;
      if (sum > totalErr) hasStrictPositive = true;
    }
    return hasStrictPositive;
  }

  /**
   * Same-degree Bernstein upper bound on `sup_{s in [0,1]} ||S(s) - N(s)/W(s)||`
   * using `max_k ||(W*S - N)_k|| / W_k` with outward binary64 rounding that
   * includes accumulated restriction/split de Casteljau rounding error.
   */
  function bernsteinRationalBound(part: IConicErrorPart): number {
    const degree: number = part.x.length - 1;
    if (degree < 1 || degree > 12 || part.w.length !== 3) return Infinity;
    const w0: number = part.w[0]!;
    const w1: number = part.w[1]!;
    const w2: number = part.w[2]!;
    const validWeights: boolean =
      w0 > 0 && w0 < Infinity &&
      w1 > 0 && w1 < Infinity &&
      w2 > 0 && w2 < Infinity;
    if (!validWeights) return Infinity;
    const epsScale: number = (16 + 8 * part.splitDepth) * Number.EPSILON;
    if (epsScale >= 0.25) return Infinity;
    const m: number = degree + 2;
    let worst: number = 0;
    for (let k: number = 0; k <= m; ++k) {
      let dx: number = 0;
      let dy: number = 0;
      let wk: number = 0;
      let magX: number = 0;
      let magY: number = 0;
      const denom: number = binomial(m, k);
      const iMin: number = Math.max(0, k - degree);
      const iMax: number = Math.min(2, k);
      for (let i: number = iMin; i <= iMax; ++i) {
        const j: number = k - i;
        const c: number = ((i === 1 ? 2 : 1) * binomial(degree, j)) / denom;
        const wi: number = part.w[i]!;
        const wx: number = wi * part.x[j]!;
        const wy: number = wi * part.y[j]!;
        const cxi: number = part.cx[i]!;
        const cyi: number = part.cy[i]!;
        dx += c * (wx - cxi);
        dy += c * (wy - cyi);
        wk += c * wi;
        magX += c * (Math.abs(wx) + Math.abs(cxi));
        magY += c * (Math.abs(wy) + Math.abs(cyi));
      }
      if (wk <= 0) return Infinity;
      const err: number =
        (AutoMovieGeometryMath.hypot(dx, dy) + epsScale * (magX + magY)) /
        (wk * (1 - epsScale));
      if (err > worst) worst = err;
    }
    return worst;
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
    let sample: number = Math.max(
      separate(s[0]!, c[0]!),
      separate(s.at(-1)!, c.at(-1)!),
    );
    const chordBound: number =
      sample + measureRecoveryChordDepth(s) + measureRecoveryChordDepth(c);
    // Skip tighter Bernstein certification when already decided by sample or chord.
    if (
      sample - part.residual > toleranceMm ||
      chordBound + part.residual <= toleranceMm
    )
      return { ...part, sample, bound: chordBound };
    if (!monotoneInApexCone(part.x, part.y))
      return { ...part, sample, bound: chordBound };
    const rationalBound: number = bernsteinRationalBound(part);
    if (rationalBound < chordBound && rationalBound + part.residual <= toleranceMm) {
      // Sample the midpoint so interior discrepancy reaches `maximumSampleErrorMm`
      // even when the tighter bound avoids subdivision.
      const mw: number = evaluateBernsteinHalf(part.w);
      if (mw > 0) {
        const midDist: number = separate(
          [evaluateBernsteinHalf(part.x), evaluateBernsteinHalf(part.y)],
          [evaluateBernsteinHalf(part.cx) / mw, evaluateBernsteinHalf(part.cy) / mw],
        );
        if (midDist > sample) sample = midDist;
      }
    }
    return {
      ...part,
      sample,
      bound: Math.max(sample, Math.min(chordBound, rationalBound)),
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
        splitDepth: previous === 0 && next === 1 ? 0 : 1,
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
      const { residual, splitDepth } = whole;
      const nextDepth: number = splitDepth + 1;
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
          splitDepth: nextDepth,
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
          splitDepth: nextDepth,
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
  splitDepth: number;
}

interface IConicErrorCell extends IConicErrorPart, IRecoveryErrorCell {}

/** Cap Gauss-Newton projection steps per conic sample. */
const MAX_PROJECT_STEPS: number = 8;

/** Exact binomial coefficient `C(n, k)` for small non-negative integers `n <= 24`. */
function binomial(n: number, k: number): number {
  const m: number = Math.min(k, n - k);
  let value: number = 1;
  for (let i: number = 1; i <= m; ++i)
    value = (value * (n - m + i)) / i;
  return value;
}

/** Evaluate a Bernstein polynomial at `s = 0.5` by de Casteljau halving. */
function evaluateBernsteinHalf(coeffs: readonly number[]): number {
  const work: number[] = coeffs.slice();
  for (let n: number = work.length - 1; n > 0; --n)
    for (let i: number = 0; i < n; ++i)
      work[i] = (work[i]! + work[i + 1]!) * 0.5;
  return work[0]!;
}
