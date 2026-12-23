import type { IPhotoSilhouette } from "../../../photo/runtime/structures/IPhotoSilhouette";
import type { IPhotoSilhouetteExtent } from "../../../photo/runtime/structures/IPhotoSilhouetteExtent";
import { PHOTO_SILHOUETTE_THRESHOLD } from "./PHOTO_SILHOUETTE_THRESHOLD";
import { crossPhotoSilhouette } from "./crossPhotoSilhouette";

/**
 * Read the foreground's highest and lowest rows.
 *
 * Each column's topmost and bottommost edges are placed with
 * `crossPhotoSilhouette`; the extent takes the highest top and lowest bottom
 * over all columns. A column whose foreground touches the top or bottom of
 * the part the detector read leaves that side unobserved.
 *
 * @param silhouette The detector's foreground.
 * @returns The extent, or null when no cell reaches the threshold.
 */
export function readPhotoSilhouetteExtent(
  silhouette: IPhotoSilhouette,
): IPhotoSilhouetteExtent | null {
  const { width: columns, height: rows, top: offset = 0, scaleY, probabilities: p } = silhouette;
  let found: boolean = false;
  let top: number | null = Infinity;
  let bottom: number | null = -Infinity;
  for (let c: number = 0; c < columns; ++c) {
    let first: number = 0;
    while (first < rows && p[first * columns + c]! < PHOTO_SILHOUETTE_THRESHOLD)
      ++first;
    if (first === rows) continue;
    found = true;
    let last: number = rows - 1;
    while (p[last * columns + c]! < PHOTO_SILHOUETTE_THRESHOLD) --last;

    if (first === 0) top = null;
    else if (top !== null)
      top = Math.min(
        top,
        offset + crossPhotoSilhouette(
          first,
          p[(first - 1) * columns + c]!,
          p[first * columns + c]!,
          scaleY,
        ),
      );
    if (last === rows - 1) bottom = null;
    else if (bottom !== null)
      bottom = Math.max(
        bottom,
        offset + crossPhotoSilhouette(
          last + 1,
          p[last * columns + c]!,
          p[(last + 1) * columns + c]!,
          scaleY,
        ),
      );
  }
  return found ? { top, bottom } : null;
}
