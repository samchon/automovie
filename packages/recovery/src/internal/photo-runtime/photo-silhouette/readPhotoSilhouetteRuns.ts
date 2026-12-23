import type { IPhotoSilhouette } from "../../../photo/runtime/structures/IPhotoSilhouette";
import type { IPhotoSilhouetteRun } from "../../../photo/runtime/structures/IPhotoSilhouetteRun";
import { PHOTO_SILHOUETTE_THRESHOLD } from "./PHOTO_SILHOUETTE_THRESHOLD";
import { crossPhotoSilhouette } from "./crossPhotoSilhouette";

/**
 * Read the foreground runs on one photo row, left to right.
 *
 * The row reads the mask row whose cell contains the pixel centre, without
 * blending rows, and places each edge with `crossPhotoSilhouette`.
 *
 * @param silhouette The detector's foreground.
 * @param y The photo row, at pixel-centre coordinates.
 * @returns The runs, empty when the row lies outside the part the detector read or has no foreground.
 */
export function readPhotoSilhouetteRuns(
  silhouette: IPhotoSilhouette,
  y: number,
): IPhotoSilhouetteRun[] {
  const { width: columns, left: offset = 0, top = 0, scaleX, probabilities: p } = silhouette;
  const row: number = Math.floor((y + 0.5 - top) / silhouette.scaleY);
  if (row < 0 || row >= silhouette.height) return [];
  const start: number = row * columns;
  const runs: IPhotoSilhouetteRun[] = [];
  let left: number | null = null;
  let inside: boolean = false;
  for (let c: number = 0; c < columns; ++c) {
    const value: number = p[start + c]!;
    const foreground: boolean = value >= PHOTO_SILHOUETTE_THRESHOLD;
    if (foreground === inside) continue;
    const edge: number | null =
      c === 0
        ? null
        : offset + crossPhotoSilhouette(c, p[start + c - 1]!, value, scaleX);
    if (foreground) left = edge;
    else runs.push({ left, right: edge });
    inside = foreground;
  }
  if (inside) runs.push({ left, right: null });
  return runs;
}
