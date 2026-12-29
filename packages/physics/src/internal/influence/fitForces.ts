import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryMath as Math3,
} from "@automovie/geometry";

import type { IForceFit } from "./IForceFit";
import { findCrossing } from "./findCrossing";
import { findTurn } from "./findTurn";
import { writeThrough } from "./writeThrough";

/** A second with a value that was read there. */
type Reading = readonly [second: number, value: number];

/**
 * Exact crossing floor (`2^-30` s) used for discontinuous force jumps where even a
 * narrow bracket straddling the jump changes the integrated force beyond tolerance.
 */
const CROSSING_FLOOR: number = 1 / 1_073_741_824;

/**
 * Initial smooth crossing bracket cap (`1/256` s) before certifying endpoint force
 * continuity (`|F(after) - F(before)| <= SMOOTH_JUMP_SHARE * limit`) or refining jumps.
 */
const SMOOTH_CROSSING_MAX: number = 1 / 256;

/**
 * Maximum share of a group's force limit allowed across a smooth crossing bracket
 * `[before, after]` so pointwise and integrated force errors stay strictly within tolerance.
 */
const SMOOTH_JUMP_SHARE: number = 0.5;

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
 * pieces per span). When exhausted before error falls below tolerance, the best
 * cubic piece is kept and the worst miss is returned in `IForceFit.miss` for
 * finding emission.
 */
const MAX_DEPTH: number = 10;

/**
 * Greatest error of a cubic through both ends and both thirds over that at the outer looks.
 *
 * It goes as `s (s - 1/3) (s - 2/3) (1 - s)`, which is at most 1/81 and 5/432 at 1/6.
 */
const GREATEST: number = 16 / 15;

/**
 * Write forces over time as cubics that miss them by no more than stated.
 *
 * Each knot span is split where a sign changes. Each piece goes through the forces at both of its ends
 * and at both thirds, so it asks for no rate, and is compared at 1/6, 1/2 and 5/6. The middle alone
 * would show nothing of a force that is odd about it. These six places are the ends, thirds and
 * middles of both halves, so a split reads each of its pieces at three new seconds. A convergence-rate guard halts
 * splitting on un-signaled jumps.
 *
 * @param read Write the forces at a second, `width` numbers in groups of three.
 * @param knots Rising seconds at which something may jump, with both ends.
 * @param signs Reads the values at whose changes of sign a force may bend, or `null` for none.
 * @param limits Greatest error of each group of three.
 */
export function fitForces(
  read: (second: number, out: Float64Array) => void,
  width: number,
  knots: readonly number[],
  signs: ((second: number, sign?: number) => readonly number[]) | null,
  limits: readonly number[],
): IForceFit {
  const times: number[] = [knots[0]!];
  const coefficients: Float64Array[] = [];
  let discarded: Float64Array | undefined;
  const marks: number[] = [];
  let miss: IForceFit.IMiss | null = null;

  const forceCache: Map<number, Float64Array> = new Map();
  const at = (second: number): Float64Array => {
    const cached: Float64Array | undefined = forceCache.get(second);
    if (cached !== undefined) return cached;
    const out: Float64Array = new Float64Array(width);
    read(second, out);
    return out;
  };
  const forceJump = (before: number, after: number): number => {
    let fBefore: Float64Array | undefined = forceCache.get(before);
    if (fBefore === undefined) {
      fBefore = new Float64Array(width);
      read(before, fBefore);
      forceCache.set(before, fBefore);
    }
    let fAfter: Float64Array | undefined = forceCache.get(after);
    if (fAfter === undefined) {
      fAfter = new Float64Array(width);
      read(after, fAfter);
      forceCache.set(after, fAfter);
    }
    let greatest: number = 0;
    for (let group: number = 0; 3 * group < width; ++group) {
      let sum: number = 0;
      for (let k: number = 3 * group; k < 3 * group + 3; ++k) {
        const diff: number = fAfter[k]! - fBefore[k]!;
        sum += diff * diff;
      }
      if (sum > 0) greatest = Math.max(greatest, Math.sqrt(sum) / limits[group]!);
    }
    return greatest;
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
        const diff: number = Cubic.cubicValue(written, 4 * k, offset) -
          actual[k]!;
        sum += diff * diff;
      }
      if (sum > 0) error = Math.max(error, Math.sqrt(sum) / limits[group]!);
    }
    return error;
  };

  for (let knotIndex: number = 1; knotIndex < knots.length; ++knotIndex)
    for (
      const span of
      splitBySigns(signs, knots[knotIndex - 1]!, knots[knotIndex]!, forceJump)
    ) {
      const open: IPending[] = [
        {
          ...span,
          depth: 0,
          parentError: Infinity,
          stallCount: 0,
          atMiddle: false,
        },
      ];
      while (open.length > 0) {
        const { start, end, last, depth, parentError, stallCount, atMiddle, ...known }: IPending = open.pop()!;
        const length: number = end - start;
        const second = (share: number): number => Math.min(
          last,
          start + length * share,
        );
        const seconds: readonly number[] = [start, ...SHARES.map(second), last];
        const values: Float64Array[] = seconds.map(
          (one, index) => known.values?.[index] ?? at(one),
        );
        const written: Float64Array = discarded ?? new Float64Array(4 * width);
        const measure = (): number => {
        const [from, , first, , next, , to] = values;
        for (let k: number = 0; k < width; ++k)
            writeThrough(written, 4 * k, length, from![k]!, first![k]!, next![k]!, to![k]!);
        return GREATEST *
            Math.max(...LOOKS.map((look) => measureAt(written, seconds[look]! - start, values[look]!)));
      };
        let error: number = measure();
        // The middle of a split belongs to the piece behind it. Something may jump there.
        if (error > 1 && atMiddle) {
          values[LAST] = at(last);
          error = measure();
        }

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
          discarded = written;
          const next = {
            depth: depth + 1,
            parentError: error,
            stallCount: nextStall,
          };
          const [from, sixth, first, middle, other, late, to] = values;
          const half: number = seconds[MIDDLE]!;
          open.push(
            {
              ...next,
              start: half,
              end,
              last,
              atMiddle: false,
              values: [middle, undefined, other, undefined, late, undefined, to],
            },
            {
              ...next,
              start,
              end: half,
              last: Math3.adjacentFloat64(half, false),
              atMiddle: true,
              values: [
                from,
                undefined,
                sixth,
                undefined,
                first,
                undefined,
                middle,
              ],
            },
          );
          continue;
        }
        if (error > 1 && error > (miss?.error ?? 0))
          miss = { second: start, error };
        times.push(end);
        coefficients.push(written);
        discarded = undefined;
        marks.push(...seconds);
      }
    }
  return { times, coefficients, marks, miss };
}

/** Bounded total piece count across an entire fit. */
const MOST: number = 4096;

/** Shares between both ends at which a piece is read. */
const SHARES: readonly number[] = [1 / 6, 1 / 3, 1 / 2, 2 / 3, 5 / 6];

/** Numbers of the readings with which a piece is compared. */
const LOOKS: readonly number[] = [1, 3, 5];

/** Number of the reading in the middle. */
const MIDDLE: number = 3;

/** Number of the reading at the end. */
const LAST: number = 6;

/** A time in which nothing changes its sign. */
interface ISpan {
  readonly start: number;

  /** Where the next one begins. */
  readonly end: number;

  /** The last second that belongs to it. */
  readonly last: number;
}

/** A time whose piece is still to be written. */
interface IPending extends ISpan {
  readonly depth: number;
  readonly parentError: number;
  readonly stallCount: number;

  /** Whether its end was read as the begin of the next piece. */
  readonly atMiddle: boolean;

  /** What was read of it before. */
  readonly values?: readonly (Float64Array | undefined)[];
}

/**
 * Split the time between two knots where a sign changes, without runaway depth.
 *
 * All values of a second come from one reading, and a second is read once.
 */
function splitBySigns(
  signs: ((second: number, sign?: number) => readonly number[]) | null,
  start: number,
  end: number,
  forceJump: (before: number, after: number) => number,
): readonly ISpan[] {
  const last: number = Math3.adjacentFloat64(end, false);
  if (signs === null) return [{ start, end, last }];
  const rows: Map<number, readonly number[]> = new Map();
  const rowAt = (second: number): readonly number[] => {
    const known: readonly number[] = rows.get(second) ?? signs(second);
    rows.set(second, known);
    return known;
  };
  const spans: ISpan[] = [];
  const marks: number[] = [start, start, start, start, last];
  let cursor: number = start;
  for (let splits: number = 0; splits < MAX_SIGN_SPLITS; ++splits) {
    if (cursor >= last) break;
    const length: number = end - cursor;
    const smoothWidth: number = Math.max(
      CROSSING_FLOOR,
      Math.min(SMOOTH_CROSSING_MAX, length / 256),
    );
    marks[0] = cursor;
    marks[1] = cursor + length / 4;
    marks[2] = cursor + length / 2;
    marks[3] = cursor + (3 * length) / 4;
    let split: readonly [before: number, after: number] | null = null;
    for (const sign of rowAt(cursor).keys()) {
      const signMemo: Map<number, number> = new Map();
      const refine = (second: number): number => {
        const memo: number | undefined = signMemo.get(second);
        if (memo !== undefined) return memo;
        const known = rows.get(second);
        if (known) {
          const val: number = known[sign]!;
          signMemo.set(second, val);
          return val;
        }
        const one = signs(second, sign);
        if (one.length === 1) {
          const val: number = one[0]!;
          signMemo.set(second, val);
          return val;
        }
        rows.set(second, one);
        const val: number = one[sign]!;
        signMemo.set(second, val);
        return val;
      };
      const found: readonly [before: number, after: number] | null = cross(
        (second) => {
          const val: number = rowAt(second)[sign]!;
          signMemo.set(second, val);
          return val;
        },
        marks,
        split?.[1] ?? end,
        refine,
        smoothWidth,
        forceJump,
      );
      if (
        found !== null &&
        found[0] >= cursor &&
        found[1] > cursor &&
        found[1] < end &&
        (split === null || found[1] < split[1])
      )
        split = found;
    }
    if (split === null) break;
    spans.push({ start: cursor, end: split[1], last: split[0] });
    cursor = split[1];
    // Nothing in the next bracket can ask for a row before its left end.
    for (const second of rows.keys()) if (second < cursor) rows.delete(second);
  }
  spans.push({ start: cursor, end, last });
  return spans;
}

/** Where a value first passes 0 behind the first mark, up to the mark behind `until`. */
function cross(
  value: (second: number) => number,
  marks: readonly number[],
  until: number,
  refine: (second: number) => number,
  smoothWidth: number,
  forceJump: (before: number, after: number) => number,
): readonly [before: number, after: number] | null {
  let from: Reading = [marks[0]!, value(marks[0]!)];
  const above: boolean = from[1] > 0;
  for (const mark of marks.slice(1)) {
    if (from[0] >= until) return null;
    const to: Reading = [mark, value(mark)];
    const turn: Reading | null = to[1] > 0 !== above
      ? to
      : findTurn(value, from, to);
    if (turn !== null) {
      let [before, after]: readonly [number, number] = findCrossing(
        refine,
        from,
        turn,
        smoothWidth,
      );
      if (after - before > CROSSING_FLOOR) {
        const jump: number = forceJump(before, after);
        if (jump > SMOOTH_JUMP_SHARE) {
          const targetWidth: number = Math.max(
            CROSSING_FLOOR,
            (after - before) * (0.25 / jump),
          );
          [before, after] = findCrossing(
            refine,
            [before, refine(before)],
            [after, refine(after)],
            targetWidth,
          );
          if (after - before > CROSSING_FLOOR && forceJump(before, after) > SMOOTH_JUMP_SHARE) {
            [before, after] = findCrossing(
              refine,
              [before, refine(before)],
              [after, refine(after)],
              CROSSING_FLOOR,
            );
          }
        }
      }
      return [before, after];
    }
    from = to;
  }
  return null;
}
