import type { IPhotoSilhouetteRun } from "../../../photo/runtime/structures/IPhotoSilhouetteRun";

/**
 * Measure the same projected foreground run in a mask and a synthetic view.
 *
 * Runs are merged and ordered from left to right. Detached arms can flank
 * the torso, so select the run nearest the centre of the foreground extent.
 * Equal distances favour the wider run. A cropped edge hides the extent.
 * Clothing and arms that overlap the torso remain part of the projection.
 */
export function centralProfileWidth(
  runs: readonly IPhotoSilhouetteRun[],
): number | null {
  if (!runs.length) return null;
  const first: number | null = runs[0]!.left;
  const last: number | null = runs[runs.length - 1]!.right;
  if (first === null || last === null) return null;
  const centre: number = (first + last) / 2;
  let bestDistance: number = Infinity;
  let width: number = 0;
  for (const { left, right } of runs) {
    if (left === null || right === null) return null;
    const distance: number = Math.max(left - centre, centre - right, 0);
    if (
      distance < bestDistance ||
      (distance === bestDistance &&
      right - left > width)
    ) {
      bestDistance = distance;
      width = right - left;
    }
  }
  // Detects arithmetic overflow in the projected foreground run width.
  return width > 0 && width < Infinity ? width : null;
}
