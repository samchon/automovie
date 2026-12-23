import { centralProfileWidth } from "../../internal/photo-runtime/photo-fit/centralProfileWidth";
import { PhotoSilhouette } from "../runtime/PhotoSilhouette";
import type { IPhotoProfileView } from "./IPhotoProfileView";

/**
 * Read front widths followed by side depths as fractions of standing height.
 *
 * Each level runs from the confirmed floor (0) to the confirmed crown (1).
 * Each aligned view contributes one ratio per observed level. Missing rows
 * stay null and these silhouette features never replace the person's marks.
 */
export function fitPhotoProfile(
  photos: readonly IPhotoProfileView[],
  levels: readonly number[],
): (number | null)[] {
  const means: (number | null)[] = new Array<number | null>(2 * levels.length).fill(
    null,
  );
  const counts: Uint32Array = new Uint32Array(means.length);
  for (const { type, marks, silhouette } of photos) {
    const { stature, floor } = marks.levels;
    if (!silhouette || stature === undefined || floor === undefined) continue;
    // The working grid is scaled back to the original integer photo height.
    const rows: number = Math.round(silhouette.height * silhouette.scaleY);
    if (stature < 0 || floor <= stature || floor > rows - 1) continue;
    const height: number = floor - stature;
    const offset: number = type === "front" ? 0 : levels.length;
    for (let i: number = 0; i < levels.length; ++i) {
      const level: number = levels[i]!;
      if (level < 0 || level > 1) continue;
      const row: number = floor - height * level;
      const width: number | null = centralProfileWidth(
        PhotoSilhouette.runs(silhouette, row),
      );
      if (width === null) continue;
      const ratio: number = width / height;
      // Detects arithmetic overflow in the silhouette width ratio.
      if (ratio <= 0 || ratio === Infinity) continue;
      const index: number = offset + i;
      const mean: number = means[index] ?? 0;
      const count: number = counts[index]! + 1;
      counts[index] = count;
      means[index] = mean + (ratio - mean) / count;
    }
  }
  return means;
}
