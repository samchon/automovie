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
  function difference(layer: number, at: number): number {
    return layers[layer + 1]![at]! - layers[layer]![at]!;
  }
  /** Equal neighbours count once, for the sample that comes first. */
  function isExtremum(layer: number, at: number, value: number): boolean {
    const sign: number = Math.sign(value);
    for (let ds: number = -1; ds <= 1; ds++)
      for (let dy: number = -1; dy <= 1; dy++)
        for (let dx: number = -1; dx <= 1; dx++) {
          const order: number = 9 * ds + 3 * dy + dx;
          if (order === 0) continue;
          const excess: number = sign *
            (difference(layer + ds, at + dy * width + dx) -
            value);
          if (order < 0 ? excess >= 0 : excess > 0) return false;
        }
    return true;
  }
  function refine(startLayer: number, startAt: number): void {
    let layer: number = startLayer,
      at: number = startAt;
    for (let move: number = 0; move < RECOVERY_SCALE_SPACE_RULES.moves; move++) {
      const value: number = difference(layer, at);
      const gx: number = (difference(layer, at + 1) -
        difference(layer, at - 1)) /
        2;
      const gy: number = (difference(layer, at + width) -
        difference(layer, at - width)) /
        2;
      const gs: number = (difference(layer + 1, at) -
        difference(layer - 1, at)) /
        2;
      const xx: number = difference(layer, at + 1) + difference(layer, at - 1) -
        2 * value;
      const yy: number = difference(layer, at + width) + difference(layer, at - width) -
        2 * value;
      const ss: number = difference(layer + 1, at) + difference(layer - 1, at) -
        2 * value;
      const xy: number = mixed(difference, layer, layer, at, 1, width);
      const xs: number = mixed(difference, layer + 1, layer - 1, at, 1, 0);
      const ys: number = mixed(difference, layer + 1, layer - 1, at, width, 0);
      // The offset solves H offset = -g by the cofactors of the symmetric H.
      const cxx: number = yy * ss - ys * ys;
      const cxy: number = xs * ys - xy * ss;
      const cxs: number = xy * ys - xs * yy;
      const cys: number = xy * xs - xx * ys;
      const curvature: number = xx * yy - xy * xy;
      const determinant: number = xx * cxx + xy * cxy + xs * cxs;
      const dx: number = -(cxx * gx + cxy * gy + cxs * gs) / determinant;
      const dy: number = -(cxy * gx +
        (xx * ss -
        xs * xs) * gy +
        cys * gs) /
        determinant;
      const ds: number = -(cxs * gx + cys * gy + curvature * gs) / determinant;
      if (!Number.isFinite(dx + dy + ds)) return;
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
      const place: number = layer * width * height + at;
      if (
        contrast < minimumContrast ||
        curvature <= 0 ||
        (xx +
          yy) ** 2 * maximumEdgeRatio >= (maximumEdgeRatio +
          1) ** 2 * curvature ||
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
  for (let layer: number = 1; layer <= last; layer++)
    for (let y: number = 1; y < height - 1; y++)
      for (let x: number = 1; x < width - 1; x++) {
        const at: number = y * width + x;
        const value: number = difference(layer, at);
        // The refined value seldom exceeds the sample, so half the limit is
        // enough to leave plain areas out.
        if (
          Math.abs(value) <= minimumContrast / 2 ||
          !isExtremum(layer, at, value)
        )
          continue;
        observed++;
        refine(layer, at);
      }
  return { observed, extrema };
}

/** Central mixed derivative along two directions, the first one possibly the scale. */
function mixed(
  difference: (layer: number, at: number) => number,
  after: number,
  before: number,
  at: number,
  one: number,
  other: number,
): number {
  return (
    (difference(after, at + one + other) -
      difference(after, at - one + other) -
      difference(before, at + one - other) +
      difference(before, at - one - other)) /
    4
  );
}
