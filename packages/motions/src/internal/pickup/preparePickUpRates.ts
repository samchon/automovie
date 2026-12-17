import type { IAutoMovieMotionHumanPreparedLimb } from "@automovie/interface";

import { readHumanArmFrameGrid } from "../arm-trajectory/readHumanArmFrameGrid";
import { HUMAN_ARM_COORDINATE_RATES } from "../arm-trajectory/timing/HUMAN_ARM_COORDINATE_RATES";
import { derivative } from "../trace-timing/human-trace-keyed/derivative";
import { peak as absolutePeak } from "../trace-timing/human-trace-keyed/peak";
import { pickUpPeakAbove } from "./pickUpPeakAbove";

/** Check displayed travel and the interior velocity peaks of local fits. */
export function preparePickUpRates(
  start: number,
  peak: number,
  end: number,
  original: Read,
  track: Pick<IAutoMovieMotionHumanPreparedLimb, "position" | "rotation" | "swivel" | "twist" | "wrist">,
  summit: number = peak,
) {
  const knots: Set<number> = new Set([start, peak, end, summit]);
  for (
    const curve of
    [track.position, track.rotation, track.swivel, track.twist, track.wrist]
  )
    for (const key of curve?.times ?? [])
      if (start < key && key < end) knots.add(key);
  const ordered: number[] = [...knots].sort(
    (a: number, b: number): number => a - b,
  );
  // Keep the original secant rejection, including both sub-frame flanks.
  const times: number[] = readHumanArmFrameGrid(...[
    ...ordered, start + (peak - start) / 3, peak - (peak - start) / 3,
    peak + (end - peak) / 3, end - (end - peak) / 3,
    start + (summit - start) / 3, summit - (summit - start) / 3,
    summit + (end - summit) / 3, end - (end - summit) / 3,
  ].sort((a: number, b: number): number => a - b));
  // The prepared curves have degree at most six. Fit seven displayed poses
  // at most one frame apart, never across a key or the excursion summit.
  const windows: number[][] = [];
  for (let i: number = 1; i < ordered.length; ++i) {
    const grid: number[] = readHumanArmFrameGrid(ordered[i - 1]!, ordered[i]!);
    for (let j: number = 0; j + 1 < grid.length; j += 6) {
      const last: number = Math.min(j + 6, grid.length - 1);
      if (last === j + 6) windows.push(grid.slice(j, last + 1));
      else {
        const a: number = grid[j]!;
        const b: number = grid[last]!;
        windows.push([
          a,
          ...[1, 2, 3, 4, 5].map((k: number): number => a + (b - a) * k / 6),
          b,
        ]);
      }
    }
  }
  const prior: Read = memoize(original);
  const reference: number[][] = windows.map((): number[] => []);
  // Only the index survives a rejected trial. As in OMPL's discrete motion
  // validator, reorder boolean checks only when no ordered result is needed.
  type Hint = { kind: "secant" | "window"; index: number };
  let hint: Hint | undefined;
  // Under uniform time scaling each speed falls by the same factor.
  // Measure the original only when an obstruction leaves no rate-feasible
  // correction. Retain the original clock when a read is unavailable.
  function minimumDuration(): number | undefined {
    let scale: number = 1;
    let previous: ReturnType<Read> = prior(start);
    if (previous === undefined) return undefined;
    for (let i: number = 1; i < times.length; ++i) {
      const next: ReturnType<Read> = prior(times[i]!);
      if (next === undefined) return undefined;
      const duration: number = times[i]! - times[i - 1]!;
      for (let axis: number = 0; axis < next.length; ++axis) {
        const bound: number = HUMAN_ARM_COORDINATE_RATES[axis]! * duration;
        if (bound === Infinity) continue;
        scale =
          Math.max(scale, Math.abs(next[axis]! - previous[axis]!) / bound);
      }
      previous = next;
    }
    for (const window of windows) {
      const duration: number = window[6]! - window[0]!;
      const values: ReturnType<typeof samples> = samples(window, prior);
      if (!values) return undefined;
      for (let axis: number = 0; axis < values[0]!.length; ++axis) {
        const bound: number = HUMAN_ARM_COORDINATE_RATES[axis]! * duration;
        if (bound === Infinity) continue;
        scale = Math.max(scale, peakDerivative(values, axis) / bound);
      }
    }
    return Number.isFinite(scale) ? (end - start) * scale : undefined;
  }
  return Object.assign(check, { minimumDuration });

  function check(
    candidate: Read,
    observe?: Observe,
    independent: boolean = false,
  ): boolean {
    const reorder: boolean = independent && observe === undefined;
    const first: Hint | undefined = reorder ? hint : undefined;
    const read: Read = memoize(candidate);
    // Keep the largest excess in degrees per second on each side.
    // Differentiate only those two intervals in the next projection.
    const excesses: number[] = [0, 0];
    const active: ((probe: Read) => number)[] = [];
    if (first?.kind === "window" && !fitsWindow(first.index)) return false;
    if (first?.kind === "secant") {
      const left: ReturnType<Read> = read(times[first.index - 1]!);
      const right: ReturnType<Read> = read(times[first.index]!);
      if (!left || !right || !fitsSecant(first.index, left, right))
        return false;
    }
    let previous: ReturnType<Read> = read(start);
    if (previous === undefined) return false;
    for (let i: number = 1; i < times.length; ++i) {
      const next: ReturnType<Read> = read(times[i]!);
      if (next === undefined) return false;
      if (
        !(first?.kind === "secant" &&
        first.index === i) &&
        !fitsSecant(i, previous, next)
      )
        return false;
      previous = next;
    }
    for (let i: number = 0; i < windows.length; ++i) {
      if (first?.kind === "window" && first.index === i) continue;
      if (!fitsWindow(i)) return false;
    }
    if (active.length === 0) return true;
    observe!((probe: Read): number =>
      Math.max(active[0]?.(probe) ?? 0, active[1]?.(probe) ?? 0),
    );
    return false;

    function fitsSecant(
      i: number,
      previous: readonly number[],
      next: readonly number[],
    ): boolean {
      const duration: number = times[i]! - times[i - 1]!;
      for (let axis: number = 0; axis < next.length; ++axis) {
        if (HUMAN_ARM_COORDINATE_RATES[axis] === Infinity) continue;
        const travel: number = Math.abs(next[axis]! - previous[axis]!);
        if (travel <= HUMAN_ARM_COORDINATE_RATES[axis]! * duration) continue;
        const a: ReturnType<Read> = prior(times[i - 1]!);
        const b: ReturnType<Read> = prior(times[i]!);
        if (!a || !b) return false;
        const bound: number = Math.max(
          HUMAN_ARM_COORDINATE_RATES[axis]! * duration,
          Math.abs(b[axis]! - a[axis]!),
        );
        if (travel > bound) {
          if (observe === undefined) {
            if (reorder) hint = { kind: "secant", index: i };
            return false;
          }
          const flank: number = times[i]! <= peak ? 0 : 1;
          const excess: number = (travel - bound) / duration;
          if (excess <= excesses[flank]!) continue;
          excesses[flank] = excess;
          active[flank] = (probe: Read): number => {
            const left: ReturnType<Read> = probe(times[i - 1]!);
            const right: ReturnType<Read> = probe(times[i]!);
            return left && right ? Math.max(0, Math.abs(right[axis]! - left[axis]!) - bound) : Infinity;
          };
        }
      }
      return true;
    }
    function fitsWindow(i: number): boolean {
      const window: number[] = windows[i]!;
      const values: ReturnType<typeof samples> = samples(window, read);
      if (!values) return false;
      const duration: number = window[6]! - window[0]!;
      let baseline: ReturnType<typeof samples>;
      for (let axis: number = 0; axis < values[0]!.length; ++axis) {
        if (HUMAN_ARM_COORDINATE_RATES[axis] === Infinity) continue;
        const allowed: number = HUMAN_ARM_COORDINATE_RATES[axis]! * duration;
        const travel: number = peakDerivative(values, axis, allowed);
        if (travel <= allowed) continue;
        const limits: number[] = reference[i]!;
        if (limits[axis] === undefined) {
          baseline ??= samples(window, prior);
          if (!baseline) return false;
          limits[axis] = peakDerivative(baseline, axis);
        }
        const bound: number = Math.max(
          HUMAN_ARM_COORDINATE_RATES[axis]! * duration,
          limits[axis]!,
        );
        if (travel > bound) {
          if (observe === undefined) {
            if (reorder) hint = { kind: "window", index: i };
            return false;
          }
          const flank: number = window[6]! <= peak ? 0 : 1;
          const excess: number = (travel - bound) / duration;
          if (excess <= excesses[flank]!) continue;
          excesses[flank] = excess;
          active[flank] = (probe: Read): number => {
            const sample: ReturnType<typeof samples> = samples(window, probe);
            return sample ? Math.max(0, peakDerivative(sample, axis, bound) - bound) : Infinity;
          };
        }
      }
      return true;
    }
  }
}
type Read = (time: number) => readonly number[] | undefined;

type Observe = (excess: (read: Read) => number) => void;

function memoize(read: Read): Read {
  const cache: Map<number, readonly number[]> = new Map();
  return (time: number): ReturnType<Read> => {
    const previous: ReturnType<Read> = cache.get(time);
    if (previous !== undefined) return previous;
    const value: ReturnType<Read> = read(time);
    if (value !== undefined) cache.set(time, value);
    return value;
  };
}

function samples(
  times: readonly number[],
  read: Read,
): (readonly number[])[] | undefined {
  const values: (readonly number[])[] = [];
  for (const time of times) {
    const value: ReturnType<Read> = read(time);
    if (!value) return undefined;
    values.push(value);
  }
  return values;
}

/**
 * Newton interpolation on the unit interval, as in SciPy e29dcb6
 * KroghInterpolator with distinct nodes. Differentiate the nested products
 * in the power basis. A nonlinear IK path is approximated only locally.
 */
function peakDerivative(
  values: readonly (readonly number[])[],
  axis: number,
  limit?: number,
): number {
  const differences: number[] = values.map(
    (q: readonly number[]): number => q[axis]!,
  );
  for (let order: number = 1; order <= 6; ++order)
    for (let j: number = 6; j >= order; --j)
      differences[j] = (differences[j]! - differences[j - 1]!) * 6 / order;
  const coefficients: number[] = [differences[6]!];
  for (let j: number = 5; j >= 0; --j) {
    // P_j(u) = difference[j] + (u - j/6) P_{j+1}(u).
    coefficients.push(coefficients.at(-1)!);
    for (let k: number = coefficients.length - 2; k > 0; --k)
      coefficients[k] = coefficients[k - 1]! - j / 6 * coefficients[k]!;
    coefficients[0] = differences[j]! - j / 6 * coefficients[0]!;
  }
  const rate: number[] = derivative(coefficients);
  return limit === undefined
    ? absolutePeak(rate)
    : (pickUpPeakAbove(rate, limit) ?? 0);
}
