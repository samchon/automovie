import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IPhotoControlDesign } from "./IPhotoControlDesign";
import { SOBOL_DIRECTIONS } from "./SOBOL_DIRECTIONS";

/**
 * Make synthetic body controls in [0, 1], one column per control.
 *
 * Training and validation use aligned, disjoint Sobol blocks in Gray order.
 * One digital shift below the last direction bit keeps every coordinate
 * interior without changing any earlier binary digit. The digits are as many as
 * the design's points need. Reserve all corners and matched opposite-face pairs
 * for boundary stress.
 *
 * @returns Fresh normalized rows, with no labels shared between partitions.
 */
export function samplePhotoControls({ axes, training, validation, pairs }: IPhotoControlDesign): {
  training: number[][];
  boundary: number[][];
  validation: number[][];
} {
  if (!Number.isInteger(axes) || axes < 1 || axes > SOBOL_DIRECTIONS.length + 1)
    throw new Error(`Expected 1 to ${SOBOL_DIRECTIONS.length + 1} controls.`);
  if (
    !power(training) ||
    !power(validation) ||
    validation > training ||
    !Number.isInteger(pairs) ||
    pairs < 0
  )
    throw new Error("Expected aligned training and validation blocks and a whole number of pairs.");
  const total: number = training + validation + axes * pairs;
  let bits: number = 0;
  while (AutoMovieGeometryMath.pow(2, bits) < total) ++bits;
  const scale: number = AutoMovieGeometryMath.pow(2, bits);
  const directions: number[][] = [
    Array.from(
      { length: bits },
      (_: unknown, j: number): number => scale >>> (j + 1),
    ),
  ];
  for (const [polynomial, initial] of SOBOL_DIRECTIONS.slice(0, axes - 1)) {
    const degree: number = initial.length;
    const row: number[] = initial.slice(0, bits).map(
      (m: number, j: number): number =>
        (scale * m) / AutoMovieGeometryMath.pow(2, j + 1),
    );
    for (let j: number = degree; j < bits; ++j) {
      const first: number = row[j - degree]!;
      let value: number = first ^ (first >>> degree);
      for (let k: number = 1; k < degree; ++k)
        if (polynomial & (1 << (degree - k))) value ^= row[j - k]!;
      row.push(value);
    }
    directions.push(row);
  }

  // Consecutive Gray codes toggle the bit of the new index's lowest one.
  const state: number[] = new Array<number>(axes).fill(0);
  let index: number = 0;
  function next(): number[] {
    if (index !== 0) {
      const bit: number = 31 - Math.clz32(index & -index);
      for (let axis: number = 0; axis < axes; ++axis)
        state[axis] = state[axis]! ^ directions[axis]![bit]!;
    }
    ++index;
    return state.map((x: number): number => (x + 0.5) / scale);
  }

  const first: number[][] = Array.from({ length: training }, next);
  const second: number[][] = Array.from({ length: validation }, next);
  const boundary: number[][] = [];
  for (let mask: number = 0; mask < AutoMovieGeometryMath.pow(2, axes); ++mask)
    boundary.push(Array.from({ length: axes }, (
      _: unknown,
      j: number,
    ): number => (mask >>> j) & 1));
  // Only the clamped coordinate changes within a pair, isolating its effect
  // even when other factors interact.
  for (let axis: number = 0; axis < axes; ++axis)
    for (let i: number = 0; i < pairs; ++i) {
      const low: number[] = next();
      const high: number[] = low.slice();
      low[axis] = 0;
      high[axis] = 1;
      boundary.push(low, high);
    }
  return { training: first, boundary, validation: second };
}

function power(count: number): boolean {
  if (!Number.isInteger(count) || count <= 0) return false;
  let remaining: number = count;
  while (remaining > 1 && remaining % 2 === 0) remaining /= 2;
  return remaining === 1;
}
