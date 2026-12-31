import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";
import type { IAutoMovieRigMaterial } from "@automovie/interface";

import type { ILooseLayer } from "./ILooseLayer";

/**
 * Read measured layers as depths over the pressure that all of them carry alike.
 *
 * @reference Johnson, Contact Mechanics, 1985, section 4.3: an elastic foundation, whose
 *   pressure at a place follows from the depth there alone.
 */
export function prepareLayers(layers: readonly ILooseLayer[]): ILayers {
  const all = layers.map(({ side, pressed }) => ({
    side, knots: listKnots(pressed), next: 0,
  }));
  const sorted: readonly number[] = [
    ...new Set(all.flatMap(({ knots }) => knots.map(([pressure]) => pressure))),
  ].sort((a, b) => a - b);
  const count: number = sorted.length;
  const pressures: Float64Array = Float64Array.from(sorted);
  const leastFirst: Float64Array = new Float64Array(count);
  const leastSum: Float64Array = new Float64Array(count);
  const mostFirst: Float64Array = new Float64Array(count);
  const mostSum: Float64Array = new Float64Array(count);
  for (let i: number = 0; i < count; ++i) {
    const pressure: number = pressures[i]!;
    let l0: number = 0;
    let l1: number = 0;
    let m0: number = 0;
    let m1: number = 0;
    for (const layer of all) {
      const { side, knots } = layer;
      // Pressures increase, so each segment is passed just once. A run
      // at exactly this pressure gives the two ends of its plateau.
      let at = layer.next;
      while (at < knots.length && knots[at][0] < pressure) ++at;
      const least = depthAt(knots, pressure, at);
      const first = at;
      while (at < knots.length && knots[at][0] === pressure) ++at;
      const most = at === first ? least : knots[at - 1][1];
      layer.next = at;
      if (side === 0) {
        l0 += least;
        m0 += most;
      } else {
        l1 += least;
        m1 += most;
      }
    }
    leastFirst[i] = l0;
    leastSum[i] = l0 + l1;
    mostFirst[i] = m0;
    mostSum[i] = m0 + m1;
  }
  let levels: readonly number[] | undefined;
  return {
    pressures,
    leastFirst,
    leastSum,
    mostFirst,
    mostSum,
    get levels() {
      if (levels) return levels;
      // A pressure plateau contributes both depths, in increasing order.
      // Only clipped rigid contacts need this list.
      const ordered: number[] = [];
      let previous = 0;
      for (let i = 0; i < count; ++i) {
        if (leastSum[i]! > previous) {
          previous = leastSum[i]!;
          ordered.push(previous);
        }
        if (mostSum[i]! > previous) {
          previous = mostSum[i]!;
          ordered.push(previous);
        }
      }
      levels = ordered;
      return levels;
    },
    reach: (pressure, last) => {
      const depths: [number, number] = [0, 0];
      for (const { side, knots } of all)
        depths[side] += readDepth(knots, pressure, last);
      return depths;
    },
  };
}

/** Pressure and depth at the ends of the straight parts of a measured layer. */
type IKnots = readonly (readonly [pressure: number, depth: number])[];

/** What layers that are pressed one behind the other do together. */
interface ILayers {
  /** Positive depths at changes of slope, shared by the rigid contact patches. */
  readonly levels: readonly number[];

  /** Every pressure at which one of them changes, rising, in pascals. */
  readonly pressures: Float64Array;

  /** Least depth of the first side at each pressure in {@link pressures}, metres. */
  readonly leastFirst: Float64Array;

  /** Least combined depth of both sides at each pressure in {@link pressures}, metres. */
  readonly leastSum: Float64Array;

  /** Greatest depth of the first side at each pressure in {@link pressures}, metres. */
  readonly mostFirst: Float64Array;

  /** Greatest combined depth of both sides at each pressure in {@link pressures}, metres. */
  readonly mostSum: Float64Array;

  /**
   * Metres by which the layers of the first and those of the second side give way under a
   * pressure. A layer may give way at one pressure from one depth to another, so the least or
   * the greatest ones are asked for.
   */
  readonly reach: (
    pressure: number,
    last: boolean,
  ) => readonly [first: number, second: number];
}

/** From nothing through the rows to the depth that no force passes. */
function listKnots(
  { area, rows, greatest }: IAutoMovieRigMaterial.IPressed,
): IKnots {
  const knots: [number, number][] = [
    [0, 0],
    ...rows.map(({ force, depth }): [number, number] => [force / area, depth]),
  ];
  const [[before, near], [last, far]] = [
    knots[knots.length - 2],
    knots[knots.length - 1],
  ];
  if (greatest > far) {
    const rise = last - before;
    const slope = rise / (far - near);
    // A pressure that overflowed cannot rise further.
    const extra = last === Infinity || rise === 0
      ? 0
      : far === near
        ? Infinity
        : slope >= MIN_NORMAL && slope < Infinity
          ? slope * (greatest - far)
          : scaledIncrement(rise, greatest - far, far - near);
    knots.push([last + extra, greatest]);
  }
  return knots;
}

/** Locate either end of a plateau for an arbitrary, possibly earlier pressure. */
function readDepth(knots: IKnots, pressure: number, last: boolean): number {
  let lo = 0;
  let hi = knots.length;
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    const value = knots[mid][0];
    if (value < pressure || (last && value === pressure)) lo = mid + 1;
    else hi = mid;
  }
  return depthAt(knots, pressure, lo);
}

/** Depth at a known bracket. Use the measured endpoint exactly at a knot. */
function depthAt(knots: IKnots, pressure: number, at: number): number {
  if (at === knots.length) return knots[at - 1][1];
  const [to, far] = knots[at];
  if (at === 0 || pressure === to) return far;
  const [from, near] = knots[at - 1];
  if (pressure === from) return near;
  if (to === Infinity) return near;
  const product = (far - near) * (pressure - from);
  const extra = product >= MIN_NORMAL && product < Infinity
    ? product / (to - from)
    : scaledIncrement(far - near, pressure - from, to - from);
  return Math.min(far, near + extra);
}

/** Smallest normal binary64 value. Below it relative rounding is no longer uniform. */
const MIN_NORMAL: number = 2.2250738585072014e-308;

/** Recover a finite increment when a slope or product left the normal range. */
function scaledIncrement(a: number, b: number, c: number): number {
  const [unit, x, y, z] = AutoMovieGeometryBinary64Operations.finiteBinary64Grid([1, a, b, c]);
  return AutoMovieGeometryBinary64Operations.roundDyadicQuotient(
    { significand: x! * y!, exponent: 0 },
    { significand: unit! * z!, exponent: 0 },
  );
}
