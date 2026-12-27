import type { IRecoveryImageOctave } from "./IRecoveryImageOctave";
import type { IRecoveryScaleExtremum } from "./IRecoveryScaleExtremum";
import { RECOVERY_SCALE_SPACE_RULES } from "./RECOVERY_SCALE_SPACE_RULES";

/**
 * Find the blobs of one octave: the extrema of the difference between
 * neighbouring blurs among the 26 neighbours in place and scale.
 *
 * A quadratic through the neighbours gives the place and the scale between the
 * samples. If it lies clearly nearer to another sample, the fit moves there and
 * starts again. An extremum below the contrast limit is noise, and one with a much
 * larger curvature across than along lies on an edge, where its place along the
 * edge is not measured.
 *
 * @param minimumContrast Least difference, in grey from 0 to 1.
 * @param maximumEdgeRatio Largest ratio of the principal curvatures.
 * @returns `observed` counts the extrema among the samples, and `extrema` are
 *   those that keep the limits, in raster order.
 * @see https://doi.org/10.1023/B:VISI.0000029664.99615.94
 */
export function findRecoveryScaleExtrema(
  octave: IRecoveryImageOctave,
  minimumContrast: number,
  maximumEdgeRatio: number,
): { observed: number; extrema: IRecoveryScaleExtremum[] } {
  const { width, height, layers } = octave;
  const last: number = layers.length - 3;
  const extrema: IRecoveryScaleExtremum[] = [];
  const reached: Set<number> = new Set<number>();
  let observed: number = 0;

  // Precompute Difference-of-Gaussian planes in float64 once per octave (avoids 27x subtraction per pixel).
  const planeCount: number = layers.length - 1;
  const pixelCount: number = width * height;
  const dogs: Float64Array[] = new Array<Float64Array>(planeCount);
  for (let s: number = 0; s < planeCount; s++) {
    const upper: Float32Array = layers[s + 1]!;
    const lower: Float32Array = layers[s]!;
    const dog: Float64Array = new Float64Array(pixelCount);
    for (let i: number = 0; i < pixelCount; i++) dog[i] = upper[i]! - lower[i]!;
    dogs[s] = dog;
  }

  /** Equal neighbours count once, for the sample that comes first. */
  function isExtremum(layer: number, at: number, value: number): boolean {
    const sign: number = value > 0 ? 1 : -1;
    for (let ds: number = -1; ds <= 1; ds++) {
      const plane: Float64Array = dogs[layer + ds]!;
      const dsBase: number = 9 * ds;
      for (let dy: number = -1; dy <= 1; dy++) {
        const rowAt: number = at + dy * width;
        const dyBase: number = dsBase + 3 * dy;
        for (let dx: number = -1; dx <= 1; dx++) {
          const order: number = dyBase + dx;
          if (order === 0) continue;
          const excess: number = sign * (plane[rowAt + dx]! - value);
          if (order < 0 ? excess >= 0 : excess > 0) return false;
        }
      }
    }
    return true;
  }
  function refine(startLayer: number, startAt: number): void {
    let layer: number = startLayer,
      at: number = startAt;
    for (let move: number = 0; move < RECOVERY_SCALE_SPACE_RULES.moves; move++) {
      const cur: Float64Array = dogs[layer]!;
      const prev: Float64Array = dogs[layer - 1]!;
      const next: Float64Array = dogs[layer + 1]!;
      const value: number = cur[at]!;
      const gx: number = (cur[at + 1]! - cur[at - 1]!) / 2;
      const gy: number = (cur[at + width]! - cur[at - width]!) / 2;
      const gs: number = (next[at]! - prev[at]!) / 2;
      const xx: number = cur[at + 1]! + cur[at - 1]! - 2 * value;
      const yy: number = cur[at + width]! + cur[at - width]! - 2 * value;
      const ss: number = next[at]! + prev[at]! - 2 * value;
      const xy: number =
        (cur[at + 1 + width]! -
          cur[at - 1 + width]! -
          cur[at + 1 - width]! +
          cur[at - 1 - width]!) /
        4;
      const xs: number =
        (next[at + 1]! - next[at - 1]! - prev[at + 1]! + prev[at - 1]!) / 4;
      const ys: number =
        (next[at + width]! -
          next[at - width]! -
          prev[at + width]! +
          prev[at - width]!) /
        4;
      // The offset solves H offset = -g by the cofactors of the symmetric H.
      const cxx: number = yy * ss - ys * ys;
      const cxy: number = xs * ys - xy * ss;
      const cxs: number = xy * ys - xs * yy;
      const cys: number = xy * xs - xx * ys;
      const curvature: number = xx * yy - xy * xy;
      const determinant: number = xx * cxx + xy * cxy + xs * cxs;
      if (determinant === 0) return;
      const dx: number = -(cxx * gx + cxy * gy + cxs * gs) / determinant;
      const dy: number = -(cxy * gx +
        (xx * ss -
        xs * xs) * gy +
        cys * gs) /
        determinant;
      const ds: number = -(cxs * gx + cys * gy + curvature * gs) / determinant;
      const column: number = at % width,
        row: number = (at - column) / width;
      const reach: number = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(ds));
      const nextLayer: number = layer + Math.round(ds);
      // Between the last sample of this octave and the first of another, no
      // other sample is an extremum, so the fit of this one stands.
      const between: boolean = reach < 1 && (nextLayer < 1 || nextLayer > last);
      if (reach > RECOVERY_SCALE_SPACE_RULES.offset && !between) {
        const nextColumn: number = column + Math.round(dx),
          nextRow: number = row + Math.round(dy);
        if (
          nextLayer < 1 ||
          nextLayer > last ||
          nextColumn < 1 ||
          nextColumn > width - 2 ||
          nextRow < 1 ||
          nextRow > height - 2
        )
          return;
        layer = nextLayer;
        at = nextRow * width + nextColumn;
        continue;
      }
      const contrast: number = Math.abs(
        value + (gx * dx + gy * dy + gs * ds) / 2,
      );
      const place: number = layer * pixelCount + at;
      const trace = xx + yy;
      const edge = maximumEdgeRatio + 1;
      if (
        contrast < minimumContrast ||
        curvature <= 0 ||
        trace * trace * maximumEdgeRatio >= edge * edge * curvature ||
        // Two samples can lead to one place.
        reached.has(place)
      )
        return;
      reached.add(place);
      extrema.push({
        x: column + dx,
        y: row + dy,
        layer: layer + ds,
        contrast,
      });
      return;
    }
  }
  const halfContrast: number = minimumContrast / 2;
  for (let layer: number = 1; layer <= last; layer++) {
    const plane: Float64Array = dogs[layer]!;
    for (let y: number = 1; y < height - 1; y++) {
      const rowOff: number = y * width;
      for (let x: number = 1; x < width - 1; x++) {
        const at: number = rowOff + x;
        const value: number = plane[at]!;
        // The refined value seldom exceeds the sample, so half the limit is
        // enough to leave plain areas out.
        if (
          Math.abs(value) <= halfContrast ||
          !isExtremum(layer, at, value)
        )
          continue;
        observed++;
        refine(layer, at);
      }
    }
  }
  return { observed, extrema };
}
