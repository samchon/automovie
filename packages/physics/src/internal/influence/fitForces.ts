import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";

import { SPARE } from "../free-flight/SPARE";
import type { IForceFit } from "./IForceFit";
import type { IRateMiss } from "./IRateMiss";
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
 * and at both thirds, so it asks for no rate. A bound of what such a piece misses proves it from these four readings, or after
 * a few halvings.
 *
 * Where no bound proves a piece it is compared at 1/6, 1/2 and 5/6, which estimates its error. The middle alone
 * would show nothing of a force that is odd about it. The seven places include the ends and thirds
 * of both halves, so a split reads each of its pieces at three new seconds. A convergence-rate guard halts
 * splitting on un-signaled jumps.
 *
 * @param read Write the forces at a second, `width` numbers in groups of three.
 * @param knots Rising seconds at which something may jump, with both ends.
 * @param signs Reads the values at whose changes of sign a force may bend, or `null` for none.
 * @param limits Greatest error of each group of three.
 * @param bound Bounds how far a piece from one second up to a later one misses the forces, as a multiple of the limits, or
 *   `null` where nothing does. A comparison may revisit a shorter interval.
 */
export function fitForces(
  read: (second: number, out: Float64Array) => void,
  width: number,
  knots: readonly number[],
  signs: ((second: number, sign?: number) => readonly number[]) | null,
  limits: readonly number[],
  bound: ((from: number, to: number) => IRateMiss) | null = null,
): IForceFit {
  const times: number[] = [knots[0]!];
  const coefficients: Float64Array[] = [];
  let discarded: Float64Array | undefined;
  const marks: number[] = [];
  let miss: IForceFit.IMiss | null = null;
  let unproved: number | null = null;
  let unresolved: IForceFit["unproved"];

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
        const diff: number = AutoMovieGeometryCubicPieceOperations.cubicValue(written, 4 * k, offset) -
          actual[k]!;
        sum += diff * diff;
      }
      if (sum > 0) error = Math.max(error, Math.sqrt(sum) / limits[group]!);
    }
    return error;
  };

  for (let knotIndex: number = 1; knotIndex < knots.length; ++knotIndex) {
    // Every second of the next interval lies behind the crossings of the last one.
    forceCache.clear();
    for (
      const span of
      splitBySigns(signs, knots[knotIndex - 1]!, knots[knotIndex]!, forceJump, bound !== null)
    ) {
      const open: IPending[] = [
        {
          ...span,
          depth: 0,
          tries: 0,
          parentError: Infinity,
          stallCount: 0,
          atMiddle: false,
        },
      ];
      while (open.length > 0) {
        const { start, end, last, depth, tries, parentError, stallCount, atMiddle, ...known }: IPending = open.pop()!;
        const length: number = end - start;
        const second = (share: number): number => Math.min(
          last,
          start + length * share,
        );
        const seconds: readonly number[] = [start, ...SHARES.map(second), last];
        const half: number = seconds[MIDDLE]!;
        const values: (Float64Array | undefined)[] = [...(known.values ?? seconds.map(() => undefined))];
        const take = (index: number): Float64Array => (values[index] ??= at(seconds[index]!));
        // The count budget is shared. A brief entry into a fluid may need
        // shorter pieces than the mean duration of a uniformly sampled fit.
        const canHalve: boolean =
          depth < MAX_DEPTH &&
          length >= 2 * SIGN_SHORTEST &&
          coefficients.length + open.length + 1 < MOST;

        // A sign bracket can end after the last reading on its first
        // side. The bound must cover the entire piece up to the next knot.
        const edge: number = AutoMovieGeometryMath.adjacentFloat64(end, false);
        const until: number = atMiddle ? end : edge;
        const rates: IRateMiss | null = bound === null || until <= start ? null : bound(start, until);
        const proof: number = rates ? countSplits(rates) : bound === null ? Infinity : 0;
        if (proof > 0 && canHalve && bound !== null &&
          tries + proof <= MOST_TRIES && depth + proof <= MAX_DEPTH) {
          const next = { depth: depth + 1, tries: tries + 1, parentError: Infinity, stallCount: 0 };
          const middle: Float64Array = take(MIDDLE);
          const [from, sixth, first, , other, late, to] = values;
          open.push(
            {
              ...next, start: half, end, last, atMiddle,
              values: [middle, undefined, other, undefined, late, undefined, to],
            },
            {
              ...next, start, end: half, last: AutoMovieGeometryMath.adjacentFloat64(half, false), atMiddle: true,
              values: [from, undefined, sixth, undefined, first, undefined, middle],
            },
          );
          continue;
        }

        const written: Float64Array = discarded ?? new Float64Array(4 * width);
        const write = (): void => {
          const [from, first, next, to]: readonly Float64Array[] = NODES.map(take);
          for (let k: number = 0; k < width; ++k)
            writeThrough(written, 4 * k, length, from![k]!, first![k]!, next![k]!, to![k]!);
        };
        const measure = (): number => {
          write();
          return GREATEST *
            Math.max(...LOOKS.map((look) => measureAt(written, seconds[look]! - start, take(look))));
        };
        if (proof === 0 && last === edge) {
          write();
          times.push(end);
          coefficients.push(written);
          discarded = undefined;
          marks.push(...NODES.map((node) => seconds[node]!));
          continue;
        }
        let error: number = measure();
        const atEnd: Float64Array = take(LAST);
        // The middle of a split belongs to the piece behind it. Something may jump there.
        if (error > 1 && atMiddle) {
          values[LAST] = at(last);
          error = measure();
        }

        // The seven readings contain both sets of four interpolation nodes
        // on the two halves. The half interpolants miss the law by the same
        // rough remainder and 1/16 of the smooth term. Their difference from
        // the single cubic is itself cubic, bounded by the maximum nodal
        // difference times the Lebesgue constant (less than 1.632).
        let margin: number = rates && error <= 1
          ? 1.632 * Math.max(error / GREATEST,
              ...NODES.map((node) => measureAt(written, seconds[node]! - start, take(node))))
          : Infinity;
        if (last < edge && margin < 1)
          margin = Math.max(margin, 1.632 * measureAt(written, edge - start, at(edge)));
        if (atMiddle && atEnd !== take(LAST) && margin < 1)
          margin = Math.max(margin, 1.632 * measureAt(written, length, atEnd));
        let halves: number = rates
          ? rates.smooth / 16 + rates.rough + margin : Infinity;
        // A branch change on just one side can dominate the remainder.
        // At the piece limit use the same seven readings with separate
        // bounds on their two cubics. This needs no further force reading.
        if (bound && rates && (rates.rough > 0 || rates.chord !== undefined) && halves > 1 && margin < 1 &&
          (!canHalve || tries === MOST_TRIES) && half > start && half < until) {
          const a: IRateMiss = bound(start, half);
          if (a.smooth + a.rough + margin <= 1) {
            const b: IRateMiss = bound(half, until);
            halves = Math.min(halves, Math.max(a.smooth + a.rough, b.smooth + b.rough) + margin);
          }
          // Where a bend spoils the fourth order, the six chords between
          // existing nodes can still enclose the difference everywhere.
          if (halves > 1 && rates.chord !== undefined)
            halves = Math.min(halves, compareChords(
              written, limits, seconds, until, margin, MAX_DEPTH - depth, bound,
              (probe) => measureAt(written, probe - start, at(probe)),
            ));
        }
        if (halves <= 1) {
          times.push(end);
          coefficients.push(written);
          discarded = undefined;
          marks.push(...seconds);
          continue;
        }

        const stalled: boolean =
          depth >= 5 &&
          error >= 0.9 * parentError &&
          error <= 1.15 * parentError;
        const nextStall: number = stalled ? stallCount + 1 : 0;
        // A long interval can straddle several branches. Its bound may be
        // infinite even though each shorter piece has one. Charge a split
        // against the proof budget only when the readings already agree.
        const forProof: boolean = error <= 1 && rates !== null && tries < MOST_TRIES;
        if (((error > 1 && nextStall < 3) || forProof) && canHalve) {
          discarded = written;
          const next = {
            depth: depth + 1,
            tries: forProof ? tries + 1 : tries,
            parentError: error,
            stallCount: nextStall,
          };
          const [from, sixth, first, middle, other, late, to] = values;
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
              last: AutoMovieGeometryMath.adjacentFloat64(half, false),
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
        if (error <= 1) {
          if (unproved === null && rates)
            unresolved = { end, error: halves };
          unproved ??= start;
        } else if (error > (miss?.error ?? 0))
          miss = { second: start, error };
        times.push(end);
        coefficients.push(written);
        discarded = undefined;
        marks.push(...seconds);
      }
    }
  }
  return { times, coefficients, marks, miss, open: unproved, unproved: unresolved };
}

/**
 * Compare the law and the cubic between consecutive readings. Each
 * departs from its own chord by at most its second Taylor coefficient
 * times the squared duration over four, plus twice its unsmoothed part.
 * The difference of the chords is bounded by their endpoint differences.
 *
 * @param margin Bound on the nodal error including interpolation gain.
 * @param budget Remaining number of bisections to bound a zero piece.
 * @returns A relative error bound, or Infinity if a chord stays open.
 */
function compareChords(
  written: Float64Array,
  limits: readonly number[],
  seconds: readonly number[],
  until: number,
  margin: number,
  budget: number,
  bound: (from: number, to: number) => IRateMiss,
  errorAt: (second: number) => number,
): number {
  const start: number = seconds[0]!;
  let worst: number = 0;
  const zero: boolean = written.every((value) => value === 0);
  let remaining: number = budget;
  // A dry piece has no cubic to compare. Bound the force itself
  // where a possible touch spoils a chord, using at most the
  // remaining depth in total and no further force readings.
  const size = (from: number, to: number, part: IRateMiss): number => {
    const peak: number = part.magnitude ?? Infinity;
    if (part.magnitude === undefined || peak <= 1 || remaining <= 0) return peak;
    const middle: number = from + (to - from) / 2;
    if (middle <= from || middle >= to) return peak;
    --remaining;
    const left: number = size(from, middle, bound(from, middle));
    return left > 1 ? peak : Math.max(left, size(middle, to, bound(middle, to)));
  };
  for (let i: number = 1; i < seconds.length; ++i) {
    const from: number = seconds[i - 1]!;
    const to: number = i === LAST ? until : seconds[i]!;
    if (to <= from) return Infinity;
    const part: IRateMiss = bound(from, to);
    const bend: number = part.chord ?? Infinity;
    // Half the second derivative of a cubic is affine. Its
    // norm is greatest at one of the two ends of the chord.
    let curve: number = 0;
    for (const at of [from - start, to - start])
      for (let k: number = 0; k < written.length / 4; k += 3) {
        let sum: number = 0;
        for (let axis: number = k; axis < k + 3; ++axis) {
          const d: number = written[4 * axis + 2]! + 3 * at * written[4 * axis + 3]!;
          sum += d * d;
        }
        curve = Math.max(curve, Math.sqrt(sum) / limits[k / 3]!);
      }
    const distance: number = to - from;
    let miss: number = (bend + curve * distance * distance / 4 + margin) * (1 + SPARE);
    if (miss > 1 && zero) miss = Math.min(miss, size(from, to, part));
    // A sharp but smooth turn can defeat the chord. Only when
    // the local fourth order can suffice, compare the two missing
    // nodes of its cubic. No new piece or subdivision is made.
    const local: number = part.smooth + part.rough;
    if (miss > 1 && local + margin <= 1) {
      let off: number = margin;
      for (const share of [1 / 3, 2 / 3]) {
        const probe: number = from + share * distance;
        off = Math.max(off, 1.632 * errorAt(probe));
      }
      miss = Math.min(miss, local + off);
    }
    worst = Math.max(worst, miss);
    if (worst > 1) return Infinity;
  }
  return worst;
}

/**
 * Count the halvings after which a bound can prove a piece, 0 where it does so at once.
 *
 * A smooth part goes down by 16 at each of them. The rest is taken to go down by 2, which a later bound confirms or not.
 *
 * @returns The number, or Infinity where more than the greatest number of them would be needed.
 */
function countSplits({ smooth, rough }: IRateMiss): number {
  let [quartic, rest]: [number, number] = [smooth, rough];
  for (let splits: number = 0; splits <= MOST_TRIES; ++splits) {
    if (quartic + rest <= 1) return splits;
    quartic /= 16;
    rest /= 2;
  }
  return Infinity;
}

/** Bounded total piece count across an entire fit. */
const MOST: number = 4096;

/**
 * How often a piece is halved for a proof alone. A bound of the fourth rate may be too great by a factor of a million, which
 * five halvings make up for.
 */
const MOST_TRIES: number = 5;

/** Numbers of the readings through which a piece goes. */
const NODES: readonly number[] = [0, 2, 4, 6];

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

  /** How often it was halved for a proof alone. */
  readonly tries: number;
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
 * Keep each isolated crossing until its bracket is reached. Initial
 * samples share a row. Later refinements ask only for the affected sign.
 *
 * @param isExact Whether each change is found as closely as a jump, so that a bound in front of it covers all but that.
 */
function splitBySigns(
  signs: ((second: number, sign?: number) => readonly number[]) | null,
  start: number,
  end: number,
  forceJump: (before: number, after: number) => number,
  isExact: boolean,
): readonly ISpan[] {
  const last: number = AutoMovieGeometryMath.adjacentFloat64(end, false);
  if (signs === null) return [{ start, end, last }];
  const initial = signs(start);
  const rows = new Map<number, readonly number[]>([[start, initial]]);
  const spans: ISpan[] = [];
  const next = new Map<number, readonly [before: number, after: number]>();
  const count = initial.length;
  const marks: number[] = [start, start, start, start, last];
  let cursor: number = start;
  for (let splits: number = 0; splits < MAX_SIGN_SPLITS; ++splits) {
    if (cursor >= last) break;
    const length: number = end - cursor;
    const smoothWidth: number = isExact
      ? CROSSING_FLOOR
      : Math.max(CROSSING_FLOOR, Math.min(SMOOTH_CROSSING_MAX, length / 256));
    marks[0] = cursor;
    marks[1] = cursor + length / 4;
    marks[2] = cursor + length / 2;
    marks[3] = cursor + (3 * length) / 4;
    // Only the shared marks warrant a complete row. A turning point
    // proposed by one sign can lie anywhere between them.
    if (splits === 0 && count > 0)
      for (const at of marks) if (!rows.has(at)) rows.set(at, signs(at));
    let split: readonly [before: number, after: number] | null = null;
    for (let sign = 0; sign < count; ++sign) {
      const saved = next.get(sign);
      if (saved && saved[0] >= cursor && saved[1] > cursor && saved[1] - saved[0] <= smoothWidth) {
        if (split === null || saved[1] < split[1]) split = saved;
        continue;
      }
      next.delete(sign);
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
        refine,
        marks,
        smoothWidth,
        forceJump,
      );
      if (
        found !== null &&
        found[0] >= cursor &&
        found[1] > cursor &&
        found[1] < end
      ) {
        next.set(sign, found);
        if (split === null || found[1] < split[1]) split = found;
      }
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

/** Where a value first passes zero after the first mark. */
function cross(
  refine: (second: number) => number,
  marks: readonly number[],
  smoothWidth: number,
  forceJump: (before: number, after: number) => number,
): readonly [before: number, after: number] | null {
  let from: Reading = [marks[0]!, refine(marks[0]!)];
  const above: boolean = from[1] > 0;
  for (const mark of marks.slice(1)) {
    const to: Reading = [mark, refine(mark)];
    const turn: Reading | null = to[1] > 0 !== above
      ? to
      : findTurn(refine, from, to);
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
