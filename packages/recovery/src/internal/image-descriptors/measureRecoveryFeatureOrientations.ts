import { AutoMovieGeometryMath } from "@automovie/geometry";

import { RECOVERY_SCALE_SPACE_RULES } from "./RECOVERY_SCALE_SPACE_RULES";

/**
 * Measure the main directions of the slope of grey around a feature.
 *
 * Every sample near the feature adds its slope to a histogram of directions,
 * weighed by a Gaussian. The highest peak is an orientation, and so is every
 * other peak of nearly the same height, each refined by a parabola.
 *
 * @param layer Row-major grey values with the blur of the feature.
 * @param sigma Blur of the feature, in samples.
 * @returns Orientations in radians, from the column axis towards the row axis;
 *   none where the picture has no slope.
 * @see https://doi.org/10.1023/B:VISI.0000029664.99615.94
 */
export function measureRecoveryFeatureOrientations(
  layer: Float32Array,
  width: number,
  height: number,
  x: number,
  y: number,
  sigma: number,
): number[] {
  const { orientationBins: bins, orientationSigma, orientationReach, orientationPeak } = RECOVERY_SCALE_SPACE_RULES;
  const window: number = orientationSigma * sigma;
  const radius: number = orientationReach * window;
  const raw: Float64Array = new Float64Array(bins);
  for (
    let row: number = Math.max(1, Math.ceil(y - radius));
    row <= Math.min(height - 2, y + radius);
    row++
  )
    for (
      let column: number = Math.max(1, Math.ceil(x - radius));
      column <= Math.min(width - 2, x + radius);
      column++
    ) {
      const offsetX = column - x;
      const offsetY = row - y;
      const distance = offsetX * offsetX + offsetY * offsetY;
      if (distance > (radius * radius)) continue;
      const at: number = row * width + column;
      const gx: number = layer[at + 1]! - layer[at - 1]!,
        gy: number = layer[at + width]! - layer[at - width]!;
      const bin: number = Math.round(
        (AutoMovieGeometryMath.atan2(gy, gx) * bins) / (2 * Math.PI),
      );
      raw[(bin + bins) % bins]! +=
        AutoMovieGeometryMath.exp(-distance / (2 * (window * window))) *
        AutoMovieGeometryMath.hypot(gx, gy);
    }
  const histogram: number[] = Array.from(raw, (
    _: number,
    at: number,
  ): number => {
    function near(offset: number): number {
      return raw[(at + offset + bins) % bins]!;
    }
    return (near(-2) + near(2) + 4 * (near(-1) + near(1)) + 6 * near(0)) / 16;
  });
  const highest: number = Math.max(...histogram);
  const orientations: number[] = [];
  histogram.forEach((value: number, at: number): void => {
    const before: number = histogram[(at + bins - 1) % bins]!,
      after: number = histogram[(at + 1) % bins]!;
    // Two equal bins are one peak between them.
    if (value <= before || value < after || value < orientationPeak * highest)
      return;
    const angle: number = ((at + (before - after) / (2 * (before - 2 * value + after))) * 2 * Math.PI) / bins;
    orientations.push(angle > Math.PI ? angle - 2 * Math.PI : angle);
  });
  return orientations;
}
