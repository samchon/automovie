import { PHOTO_FIT_EXTENT } from "../../internal/photo-runtime/photo-fit/PHOTO_FIT_EXTENT";
import { PHOTO_FIT_VIEWS } from "../../internal/photo-runtime/photo-fit/PHOTO_FIT_VIEWS";
import { centralProfileWidth } from "../../internal/photo-runtime/photo-fit/centralProfileWidth";
import { PhotoSilhouette } from "../runtime/PhotoSilhouette";
import type { IPhotoProfileView } from "./IPhotoProfileView";

/**
 * Read the widths of each view in turn as fractions of standing height.
 *
 * Each level runs from the confirmed floor (0) to the confirmed crown (1).
 * Each aligned view contributes one ratio per observed level. Missing rows
 * stay null and these silhouette features never replace the person's marks.
 *
 * @param levels Section heights in the order of the silhouette model.
 * @param views View names in the order of the silhouette model: front widths,
 * then side depths for the packaged one. Photos of another view are skipped.
 * @param extent Landmarks at the levels 1 and 0, the crown and the floor for
 * the packaged one.
 * @see [Every way and when it fits](https://github.com/samchon/automovie/blob/master/packages/recovery/README.md#choose-a-way)
 */
export function fitPhotoProfile(
  photos: readonly IPhotoProfileView[],
  levels: readonly number[],
  views: readonly string[] = PHOTO_FIT_VIEWS,
  extent: readonly [top: string, bottom: string] = PHOTO_FIT_EXTENT,
): (number | null)[] {
  const means: (number | null)[] = new Array<number | null>(views.length * levels.length).fill(
    null,
  );
  const counts: Uint32Array = new Uint32Array(means.length);
  for (const { type, marks, silhouette } of photos) {
    const top: number | undefined = marks.levels[extent[0]];
    const floor: number | undefined = marks.levels[extent[1]];
    const view: number = typeof type === "string" ? views.indexOf(type) : -1;
    if (view < 0 || !silhouette || top === undefined || floor === undefined)
      continue;
    // The working grid is scaled back to the original integer photo height.
    const rows: number = Math.round(silhouette.height * silhouette.scaleY);
    if (top < 0 || floor <= top || floor > rows - 1) continue;
    const height: number = floor - top;
    const offset: number = view * levels.length;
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
