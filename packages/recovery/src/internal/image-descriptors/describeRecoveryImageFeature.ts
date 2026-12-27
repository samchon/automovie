import { AutoMovieGeometryMath } from "@automovie/geometry";

import { RECOVERY_SCALE_SPACE_RULES } from "./RECOVERY_SCALE_SPACE_RULES";

/**
 * Describe the picture around a feature by the slopes of grey in 4 by 4 cells
 * and 8 directions, turned with the feature and sized by its scale.
 *
 * Each sample is shared between the neighbouring cells and directions, so that
 * a small shift changes the description little. The normalized vector does not
 * depend on the light's strength; cutting its largest components and
 * normalizing again lessens the effect of light that is not even.
 *
 * Samples beyond the picture add nothing. A feature near the edge is therefore
 * described by the part of its window inside the picture.
 *
 * @param layer Row-major grey values with the blur of the feature.
 * @param sigma Blur of the feature, in samples.
 * @param angle Orientation of the feature in radians.
 * @returns A new unit vector, or null where the window has no slope.
 * @see https://doi.org/10.1023/B:VISI.0000029664.99615.94
 */
export function describeRecoveryImageFeature(
  layer: Float32Array,
  width: number,
  height: number,
  x: number,
  y: number,
  sigma: number,
  angle: number,
): Float64Array | null {
  const { cells, directions, cellSigmas, largestComponent } = RECOVERY_SCALE_SPACE_RULES;
  const descriptor: Float64Array = new Float64Array(cells * cells * directions);
  const cell: number = cellSigmas * sigma;
  // The turned window with the half cell beyond it that still adds to a cell.
  const reach: number = (cell * Math.SQRT2 * (cells + 1)) / 2;
  const cosine: number = AutoMovieGeometryMath.cos(angle),
    sine: number = AutoMovieGeometryMath.sin(angle);
  for (
    let row: number = Math.max(1, Math.ceil(y - reach));
    row <= Math.min(height - 2, y + reach);
    row++
  )
    for (
      let column: number = Math.max(1, Math.ceil(x - reach));
      column <= Math.min(width - 2, x + reach);
      column++
    ) {
      const u: number = (cosine * (column - x) + sine * (row - y)) / cell,
        v: number = (cosine * (row - y) - sine * (column - x)) / cell;
      const across: number = u + (cells - 1) / 2,
        down: number = v + (cells - 1) / 2;
      if (across <= -1 || across >= cells || down <= -1 || down >= cells)
        continue;
      const at: number = row * width + column;
      const gx: number = layer[at + 1]! - layer[at - 1]!,
        gy: number = layer[at + width]! - layer[at - width]!;
      // The Gaussian's deviation is half the width of the window.
      const magnitude: number =
        AutoMovieGeometryMath.hypot(gx, gy) *
        AutoMovieGeometryMath.exp((-2 * (u * u + v * v)) / (cells * cells));
      const turn: number =
        ((AutoMovieGeometryMath.atan2(gy, gx) - angle) * directions) /
        (2 * Math.PI);
      const firstAcross: number = Math.floor(across),
        firstDown: number = Math.floor(down),
        firstTurn: number = Math.floor(turn);
      for (
        let i: number = Math.max(0, firstDown);
        i <= Math.min(cells - 1, firstDown + 1);
        i++
      )
        for (
          let j: number = Math.max(0, firstAcross);
          j <= Math.min(cells - 1, firstAcross + 1);
          j++
        )
          for (let k: number = firstTurn; k <= firstTurn + 1; k++) {
            const direction: number = ((k %
              directions) +
              directions) %
              directions;
            descriptor[(i * cells + j) * directions + direction]! +=
              magnitude * (1 -
                Math.abs(down - i)) * (1 -
                Math.abs(across - j)) * (1 -
                Math.abs(turn - k));
          }
    }
  if (!normalize(descriptor)) return null;
  for (let at: number = 0; at < descriptor.length; at++)
    descriptor[at] = Math.min(descriptor[at]!, largestComponent);
  normalize(descriptor);
  return descriptor;
}

/** Divide a vector by its length, unless that is zero. */
function normalize(vector: Float64Array): boolean {
  let squared: number = 0;
  for (const value of vector) squared += value * value;
  if (squared === 0) return false;
  const length: number = Math.sqrt(squared);
  for (let at: number = 0; at < vector.length; at++)
    vector[at] = vector[at]! / length;
  return true;
}
