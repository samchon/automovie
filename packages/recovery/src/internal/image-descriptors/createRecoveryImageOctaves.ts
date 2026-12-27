import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IRecoveryImageOctave } from "./IRecoveryImageOctave";
import { RECOVERY_SCALE_SPACE_RULES } from "./RECOVERY_SCALE_SPACE_RULES";
import { filterRecoveryImageGaussian } from "./filterRecoveryImageGaussian";

/**
 * Blur a grey picture to a scale space, one octave at a time.
 *
 * The first octave samples the picture twice as densely, by linear
 * interpolation, so that structures of one pixel have a scale too. Each further
 * octave takes every second sample of the layer with twice the first blur.
 * Sample zero of every octave is the centre of pixel zero.
 *
 * The number of octaves follows from the picture's lesser side: the last one
 * still has some samples across.
 *
 * @param grey Row-major grey values from 0 to 1; only read.
 * @see https://doi.org/10.1023/B:VISI.0000029664.99615.94
 */
export function* createRecoveryImageOctaves(
  grey: Float64Array,
  width: number,
  height: number,
): Generator<IRecoveryImageOctave, void, undefined> {
  const { pictureSigma, firstSigma, intervals } = RECOVERY_SCALE_SPACE_RULES;
  let columns: number = 2 * width - 1,
    rows: number = 2 * height - 1;
  const octaves: number = Math.round(
    AutoMovieGeometryMath.log(Math.min(columns, rows)) / Math.LN2 - 2,
  );
  if (octaves < 1) return;
  // Each octave has the same blur increments in its own pixel units.
  const increments: number[] = [];
  for (
    let layer: number = 1, sigma: number = firstSigma;
    layer < intervals + 3;
    layer++
  ) {
    const target: number = firstSigma *
      AutoMovieGeometryMath.pow(2, layer / intervals);
    increments.push(Math.sqrt(target * target - sigma * sigma));
    sigma = target;
  }
  const doubled: number = 2 * pictureSigma;
  let current: Float64Array = filterRecoveryImageGaussian(
    doubleSampling(grey, width, height),
    columns,
    rows,
    Math.sqrt(firstSigma * firstSigma - doubled * doubled),
  );
  for (
    let octave: number = 0, spacing: number = 0.5;
    octave < octaves;
    octave++, spacing *= 2
  ) {
    const layers: Float32Array[] = [Float32Array.from(current)];
    let next: Float64Array = current;
    for (let layer: number = 1; layer <= increments.length; layer++) {
      current =
        filterRecoveryImageGaussian(current, columns, rows, increments[layer - 1]!);
      layers.push(Float32Array.from(current));
      if (layer === intervals) next = current;
    }
    yield { width: columns, height: rows, spacing, layers };
    const coarseColumns: number = Math.ceil(columns / 2),
      coarseRows: number = Math.ceil(rows / 2);
    current = new Float64Array(coarseColumns * coarseRows);
    for (let y: number = 0; y < coarseRows; y++)
      for (let x: number = 0; x < coarseColumns; x++)
        current[y * coarseColumns + x] = next[2 * y * columns + 2 * x]!;
    columns = coarseColumns;
    rows = coarseRows;
  }
}

function doubleSampling(
  grey: Float64Array,
  width: number,
  height: number,
): Float64Array {
  const columns: number = 2 * width - 1,
    rows: number = 2 * height - 1;
  const doubled: Float64Array = new Float64Array(columns * rows);
  for (let y: number = 0; y < rows; y++) {
    const above: number = (y >> 1) * width,
      below: number = ((y + 1) >> 1) * width;
    for (let x: number = 0; x < columns; x++) {
      const left: number = x >> 1,
        right: number = (x + 1) >> 1;
      doubled[y * columns + x] =
        (grey[above +
          left]! +
          grey[above +
          right]! +
          grey[below +
          left]! +
          grey[below +
          right]!) / 4;
    }
  }
  return doubled;
}
