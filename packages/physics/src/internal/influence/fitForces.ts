import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryMath as Math3,
} from "@automovie/geometry";

import type { IForceFit } from "./IForceFit";
import { findCrossing } from "./findCrossing";
import { findTurn } from "./findTurn";

/**
 * Finite-difference derivative offset (`1/8192 s ≈ 1.22e-4 s`), near the
 * binary64 optimal step `ε_mach^(1/3) ≈ 6e-6` for second-order three-point
 * one-sided differences (Burden & Faires, *Numerical Analysis*, 9th ed., ch. 4.1).
 * Fixed film-second offset; scales only inside the caller's span when clamped.
 */
const STEP: number = 1 / 8192;

/**
 * Fixed film-second span floor (`1/4096 s`) for sign-crossing isolation so
 * degenerate tangent zeros terminate deterministically; any unmet error is
 * returned in `IForceFit.miss` and reported by `measureInfluence`.
 */
const SIGN_SHORTEST: number = 1 / 4096;

/**
 * Dimensionless cap (`64`) on sign-crossing splits inside one initial knot
 * span; if exhausted, remaining crossings are refined under `MAX_DEPTH` and any
 * residual above tolerance is returned in `IForceFit.miss`.
 */
const MAX_SIGN_SPLITS: number = 64;

/**
 * Dimensionless adaptive binary subdivision depth cap (`10`, up to `2^10 = 1024`
 * Hermite pieces per span, Burden & Faires, 9th ed., ch. 3.4). When exhausted
 * before error falls below tolerance, the best cubic piece is kept and the
 * worst miss is returned in `IForceFit.miss` for finding emission.
 */
const MAX_DEPTH: number = 10;

/**
 * Write forces over time as cubics that miss them by no more than stated.
 *
 * Each knot span is split at exact sign crossings, then refined strictly by
 * tolerance vs quarter-point (`1/4`, `1/2`, `3/4`) cubic Hermite error with
 * endpoint/midpoint sample reuse and a convergence-rate guard that halts
 * splitting on un-signaled jump discontinuities instead of chasing `2^-20` s.
 *
 * @param read Write the forces at a second, `width` numbers in groups of three.
 * @param knots Rising seconds at which something may jump, with both ends.
 * @param limits Greatest error of each group of three.
 */
export function fitForces(
  read: (second: number, out: Float64Array) => void,
  width: number,
  knots: readonly number[],
  signs: readonly ((second: number) => number)[],
  limits: readonly number[],
): IForceFit {
  const times: number[] = [knots[0]!];
  const coefficients: Float64Array[] = [];
  let miss: IForceFit.IMiss | null = null;

  const at = (second: number): Float64Array => {
    const out: Float64Array = new Float64Array(width);
    read(second, out);
    return out;
  };
  /** The rate at an end from two distances inward, whose first errors cancel. */
  const rate = (
    second: number,
    inward: number,
    value: Float64Array,
  ): Float64Array => {
    const [near, far]: [number, number] = [
      second + inward - second,
      second + 2 * inward - second,
    ];
    const [one, two]: [Float64Array, Float64Array] = [
      at(second + near),
      at(second + far),
    ];
    return value.map(
      (own, k) => (((one[k]! - own) * far) / near - ((two[k]! - own) * near) / far) / (far - near),
    );
  };
  /** Where a value first passes 0 behind the first mark. */
  const cross = (
    sign: (second: number) => number,
    marks: readonly number[],
  ): number | null => {
    const above: boolean = sign(marks[0]!) > 0;
    const left = (second: number): boolean => sign(second) > 0 !== above;
    for (const [k, to] of marks.entries()) {
      if (k === 0) continue;
      const turn: number | null = left(to)
        ? to
        : findTurn(sign, marks[k - 1]!, to);
      if (turn !== null) return findCrossing(left, marks[k - 1]!, turn);
    }
    return null;
  };

  /** Relative error of a cubic piece against an actual reading at `offset`. */
  const measureAt = (
    written: Float64Array,
    offset: number,
    actual: Float64Array,
  ): number => {
    let error: number = 0;
    for (let group: number = 0; 3 * group < width; ++group) {
      let sum: number = 0;
      for (let k: number = 3 * group; k < 3 * group + 3; ++k) {
        const diff: number = Cubic.cubicValue(written, 4 * k, offset) - actual[k]!;
        sum += diff * diff;
      }
      if (sum > 0) error = Math.max(error, Math.sqrt(sum) / limits[group]!);
    }
    return error;
  };

  /** Split one initial knot interval at exact sign crossings without runaway depth. */
  const splitBySigns = (spanStart: number, spanEnd: number): readonly [number, number][] => {
    if (signs.length === 0) return [[spanStart, spanEnd]];
    const spans: [number, number][] = [];
    let cursor: number = spanStart;
    for (let splits: number = 0; splits < MAX_SIGN_SPLITS; ++splits) {
      const length: number = spanEnd - cursor;
      if (length < 2 * SIGN_SHORTEST) break;
      const last: number = Math3.adjacentFloat64(spanEnd, false);
      const marks: readonly number[] = [
        cursor,
        cursor + length / 4,
        cursor + length / 2,
        cursor + (3 * length) / 4,
        last,
      ];
      let split: number | null = null;
      for (const sign of signs) {
        const second: number | null = cross(sign, marks);
        if (
          second !== null &&
          second - cursor > SIGN_SHORTEST &&
          spanEnd - second > SIGN_SHORTEST
        )
          split = split === null ? second : Math.min(split, second);
      }
      if (split === null) break;
      spans.push([cursor, split]);
      cursor = split;
    }
    spans.push([cursor, spanEnd]);
    return spans;
  };

  interface IPendingSpan {
    readonly start: number;
    readonly end: number;
    readonly depth: number;
    readonly parentError: number;
    readonly stallCount: number;
    readonly fromVal?: Float64Array;
    readonly toVal?: Float64Array;
    readonly midVal?: Float64Array;
  }

  for (let knotIndex: number = 1; knotIndex < knots.length; ++knotIndex) {
    const signSpans = splitBySigns(knots[knotIndex - 1]!, knots[knotIndex]!);
    for (const [spanStart, spanEnd] of signSpans) {
      const open: IPendingSpan[] = [
        { start: spanStart, end: spanEnd, depth: 0, parentError: Infinity, stallCount: 0 },
      ];
      while (open.length > 0) {
        const current: IPendingSpan = open.pop()!;
        const { start, end, depth, parentError, stallCount } = current;
        const last: number = Math3.adjacentFloat64(end, false);
        const length: number = end - start;
        const from: Float64Array = current.fromVal ?? at(start);
        const to: Float64Array = current.toVal ?? at(last);
        const step: number = Math.min(STEP, length / 4);
        const leave: Float64Array = rate(start, step, from);
        const enter: Float64Array = rate(last, -step, to);
        const written: Float64Array = new Float64Array(4 * width);
        for (let k: number = 0; k < width; ++k)
          Cubic.writeCubicPiece(written, 4 * k, length, from[k]!, leave[k]!, to[k]!, enter[k]!);

        const q1Time: number = start + length / 4;
        const midTime: number = start + length / 2;
        const q3Time: number = start + (3 * length) / 4;
        const q1Val: Float64Array = at(q1Time);
        const midVal: Float64Array = current.midVal ?? at(midTime);
        const q3Val: Float64Array = at(q3Time);
        const error: number = Math.max(
          measureAt(written, q1Time - start, q1Val),
          measureAt(written, midTime - start, midVal),
          measureAt(written, q3Time - start, q3Val),
        );

        const stalled: boolean =
          depth >= 5 &&
          error >= 0.9 * parentError &&
          error <= 1.15 * parentError;
        const nextStall: number = stalled ? stallCount + 1 : 0;
        // The count budget is shared. A brief entry into a fluid may need
        // shorter pieces than the mean duration of a uniformly sampled fit.
        const canSplit: boolean =
          error > 1 &&
          depth < MAX_DEPTH &&
          nextStall < 3 &&
          length >= 2 * SIGN_SHORTEST &&
          coefficients.length + open.length + 1 < MOST;
        if (canSplit) {
          open.push(
            {
              start: midTime,
              end,
              depth: depth + 1,
              parentError: error,
              stallCount: nextStall,
              fromVal: midVal,
              toVal: to,
              midVal: q3Val,
            },
            {
              start,
              end: midTime,
              depth: depth + 1,
              parentError: error,
              stallCount: nextStall,
              fromVal: from,
              midVal: q1Val,
            },
          );
          continue;
        }
        if (error > 1 && error > (miss?.error ?? 0))
          miss = { second: start, error };
        times.push(end);
        coefficients.push(written);
      }
    }
  }
  return { times, coefficients, miss };
}

/** Bounded total piece count across an entire fit. */
const MOST: number = 4096;
