import { PHOTO_SILHOUETTE_THRESHOLD } from "./PHOTO_SILHOUETTE_THRESHOLD";

/**
 * Locate a foreground edge between two neighbouring cells on one axis.
 *
 * Cells i − 1 and i hold values on opposite sides of the threshold, centred
 * at mask edge coordinates i − 1/2 and i + 1/2. The field is taken as linear
 * between the centres, as marching squares places a contour on a sampled
 * field, so the edge lies at i − 1/2 + t with t = (threshold − before) /
 * (after − before). Mask edge coordinate e is the photo's pixel-centre
 * coordinate e · scale − 1/2.
 *
 * @param i The later cell's index.
 * @param before Cell i − 1's probability.
 * @param after Cell i's probability.
 * @param scale Photo pixels per cell along the axis.
 * @returns The edge at the photo's pixel-centre coordinate.
 */
export function crossPhotoSilhouette(
  i: number,
  before: number,
  after: number,
  scale: number,
): number {
  const t: number = (PHOTO_SILHOUETTE_THRESHOLD - before) / (after - before);
  return (i - 0.5 + t) * scale - 0.5;
}
