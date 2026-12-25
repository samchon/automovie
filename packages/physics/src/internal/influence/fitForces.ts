import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryMath as Math3,
} from "@automovie/geometry";

import type { IForceFit } from "./IForceFit";
import { findCrossing } from "./findCrossing";
import { findTurn } from "./findTurn";

/** Seconds between two readings for a rate: about the cube root of rounding. */
const STEP: number = 1 / 8192;

/** Film frame step, seconds, used as the primary monotone Hermite grid spacing. */
const FRAME_STEP: number = 1 / 30;

/** Shortest piece, seconds, for exact sign crossings and bounded local refinement. */
const SHORTEST: number = 1 / 1024;

/** Maximum sign-crossing splits inside one initial knot span. */
const MAX_SIGN_SPLITS: number = 64;

/** Maximum bounded midpoint refinements on sub-pieces that miss tolerance. */
const MAX_REFINEMENTS: number = 2;

/**
 * Write forces over time as cubics that miss them by no more than stated.
 *
 * Each knot span is split at exact sign crossings, then checked against a single
 * Hermite cubic. Spans that miss tolerance are evaluated on a bounded knot +
 * midpoint + `FRAME_STEP` grid with Fritsch-Carlson / Brodlie monotone Hermite
 * slopes (and at most two bounded midpoint refinements on pieces that still
 * exceed tolerance), avoiding runaway recursive bisection.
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

  /** Relative error of a cubic piece against an actual reading at `second`. */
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
      if (length < 2 * SHORTEST) break;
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
          second - cursor > SHORTEST &&
          spanEnd - second > SHORTEST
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

  for (let knotIndex: number = 1; knotIndex < knots.length; ++knotIndex) {
    const signSpans = splitBySigns(knots[knotIndex - 1]!, knots[knotIndex]!);
    for (const [start, end] of signSpans) {
      const last: number = Math3.adjacentFloat64(end, false);
      const length: number = end - start;
      const [from, to]: [Float64Array, Float64Array] = [at(start), at(last)];
      const step: number = Math.min(STEP, length / 4);
      const [leave, enter]: [Float64Array, Float64Array] = [
        rate(start, step, from),
        rate(last, -step, to),
      ];
      const single: Float64Array = new Float64Array(4 * width);
      for (let k: number = 0; k < width; ++k)
        Cubic.writeCubicPiece(single, 4 * k, length, from[k]!, leave[k]!, to[k]!, enter[k]!);

      const quarterTime: number = start + length / 4;
      const midTime: number = start + length / 2;
      const threeQuarterTime: number = start + (3 * length) / 4;
      const quarterVal: Float64Array = at(quarterTime);
      const midVal: Float64Array = at(midTime);
      const threeQuarterVal: Float64Array = at(threeQuarterTime);
      const singleError: number = Math.max(
        measureAt(single, quarterTime - start, quarterVal),
        measureAt(single, midTime - start, midVal),
        measureAt(single, threeQuarterTime - start, threeQuarterVal),
      );
      if (singleError <= 1 || length < 2 * SHORTEST || coefficients.length >= MOST) {
        if (singleError > 1 && singleError > (miss?.error ?? 0))
          miss = { second: start, error: singleError };
        times.push(end);
        coefficients.push(single);
        continue;
      }

      // Build a bounded knot + midpoint + FRAME_STEP grid and fit monotone Hermite cubics.
      const remaining: number = Math.max(1, MOST - coefficients.length);
      const count: number = Math.min(
        remaining,
        Math.max(2, Math.ceil(length / FRAME_STEP)),
      );
      let gridTimes: number[] = [];
      let gridValues: Float64Array[] = [];
      for (let i: number = 0; i <= count; ++i) {
        const t: number = i === 0 ? start : i === count ? end : start + (length * i) / count;
        gridTimes.push(t);
        if (i === 0) gridValues.push(from);
        else if (i === count) gridValues.push(to);
        else if (2 * i === count) gridValues.push(midVal);
        else if (4 * i === count) gridValues.push(quarterVal);
        else if (4 * i === 3 * count) gridValues.push(threeQuarterVal);
        else gridValues.push(at(t));
      }

      // Up to MAX_REFINEMENTS bounded midpoint insertions on sub-pieces whose midpoint misses.
      for (let round: number = 0; round < MAX_REFINEMENTS; ++round) {
        const slopes = monotoneSlopes(gridTimes, gridValues, width);
        const nextTimes: number[] = [gridTimes[0]!];
        const nextValues: Float64Array[] = [gridValues[0]!];
        let refined: boolean = false;
        let budget: number = Math.max(0, MOST - coefficients.length - (gridTimes.length - 1));
        for (let i: number = 0; i < gridTimes.length - 1; ++i) {
          const t0: number = gridTimes[i]!;
          const t1: number = gridTimes[i + 1]!;
          const h: number = t1 - t0;
          const piece: Float64Array = new Float64Array(4 * width);
          for (let k: number = 0; k < width; ++k)
            Cubic.writeCubicPiece(
              piece,
              4 * k,
              h,
              gridValues[i]![k]!,
              slopes[i]![k]!,
              gridValues[i + 1]![k]!,
              slopes[i + 1]![k]!,
            );
          if (budget > 0 && h >= 2 * SHORTEST) {
            const tm: number = t0 + h / 2;
            const vm: Float64Array = at(tm);
            if (measureAt(piece, tm - t0, vm) > 1) {
              nextTimes.push(tm);
              nextValues.push(vm);
              --budget;
              refined = true;
            }
          }
          nextTimes.push(t1);
          nextValues.push(gridValues[i + 1]!);
        }
        gridTimes = nextTimes;
        gridValues = nextValues;
        if (!refined) break;
      }

      const finalSlopes = monotoneSlopes(gridTimes, gridValues, width);
      for (let i: number = 0; i < gridTimes.length - 1; ++i) {
        const t0: number = gridTimes[i]!;
        const t1: number = gridTimes[i + 1]!;
        const h: number = t1 - t0;
        const written: Float64Array = new Float64Array(4 * width);
        for (let k: number = 0; k < width; ++k)
          Cubic.writeCubicPiece(
            written,
            4 * k,
            h,
            gridValues[i]![k]!,
            finalSlopes[i]![k]!,
            gridValues[i + 1]![k]!,
            finalSlopes[i + 1]![k]!,
          );
        const tm: number = t0 + h / 2;
        const err: number = measureAt(written, tm - t0, at(tm));
        if (err > 1 && err > (miss?.error ?? 0))
          miss = { second: t0, error: err };
        times.push(t1);
        coefficients.push(written);
      }
    }
  }
  return { times, coefficients, miss };
}

/**
 * Compute Fritsch-Carlson / Brodlie monotone Hermite tangents across a knot grid.
 */
function monotoneSlopes(
  times: readonly number[],
  values: readonly Float64Array[],
  width: number,
): readonly Float64Array[] {
  const count: number = times.length;
  const slopes: Float64Array[] = Array.from({ length: count }, () => new Float64Array(width));
  if (count < 2) return slopes;
  if (count === 2) {
    const h: number = times[1]! - times[0]!;
    for (let k: number = 0; k < width; ++k) {
      const d: number = (values[1]![k]! - values[0]![k]!) / h;
      slopes[0]![k] = d;
      slopes[1]![k] = d;
    }
    return slopes;
  }
  const h: Float64Array = new Float64Array(count - 1);
  for (let i: number = 0; i < count - 1; ++i) h[i] = times[i + 1]! - times[i]!;
  for (let k: number = 0; k < width; ++k) {
    let prevD: number = (values[1]![k]! - values[0]![k]!) / h[0]!;
    const secondD: number = (values[2]![k]! - values[1]![k]!) / h[1]!;
    let m0: number = ((2 * h[0]! + h[1]!) * prevD - h[0]! * secondD) / (h[0]! + h[1]!);
    if (m0 * prevD <= 0) m0 = 0;
    else if (prevD * secondD <= 0 && Math.abs(m0) > 3 * Math.abs(prevD)) m0 = 3 * prevD;
    slopes[0]![k] = m0;

    let lastD: number = prevD;
    let prevPrevD: number = prevD;
    for (let i: number = 1; i < count - 1; ++i) {
      const currD: number = (values[i + 1]![k]! - values[i]![k]!) / h[i]!;
      if (prevD * currD > 0) {
        const w1: number = 2 * h[i]! + h[i - 1]!;
        const w2: number = h[i]! + 2 * h[i - 1]!;
        slopes[i]![k] = (w1 + w2) / (w1 / prevD + w2 / currD);
      } else {
        slopes[i]![k] = 0;
      }
      prevPrevD = prevD;
      prevD = currD;
      lastD = currD;
    }
    const hLast: number = h[count - 2]!;
    const hPrev: number = h[count - 3]!;
    let mn: number = ((2 * hLast + hPrev) * lastD - hLast * prevPrevD) / (hLast + hPrev);
    if (mn * lastD <= 0) mn = 0;
    else if (lastD * prevPrevD <= 0 && Math.abs(mn) > 3 * Math.abs(lastD)) mn = 3 * lastD;
    slopes[count - 1]![k] = mn;
  }
  return slopes;
}

/** Bounded total piece count across an entire fit. */
const MOST: number = 4096;
