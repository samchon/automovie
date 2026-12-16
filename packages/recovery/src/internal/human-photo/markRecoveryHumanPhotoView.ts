import type {
  IAutoMovieRecoveryHumanPhotoLevel,
  IAutoMovieRecoveryHumanPhotoView,
} from "@automovie/interface";

import type { IRecoveryHumanPhotoMark } from "./IRecoveryHumanPhotoMark";
import { combineRecoveryHumanPhotoSource } from "./combineRecoveryHumanPhotoSource";

/**
 * Reads every measure an admitted photo marks, in pixels: each height from its
 * landmark down to the floor, the inseam from the crotch down to the outer
 * ankle point, and each width between its edges. A height needs the floor;
 * without it the photo marks no height. Admission orders every pair, so each
 * difference is positive, though it may overflow.
 */
export function markRecoveryHumanPhotoView(
  view: IAutoMovieRecoveryHumanPhotoView,
  path: string,
): IRecoveryHumanPhotoMark[] {
  const marks: IRecoveryHumanPhotoMark[] = [];
  const floor: IAutoMovieRecoveryHumanPhotoLevel | undefined = view.floor;
  if (floor !== undefined)
    for (const [index, height] of view.heights.entries())
      marks.push({
        field: height.field,
        pixels: floor.y - height.y,
        source: combineRecoveryHumanPhotoSource(height.source, floor.source),
        path: path + ".heights[" + index + "].y",
      });
  if (view.inseam !== undefined)
    marks.push({
      field: "inseam",
      pixels: view.inseam.malleolus.y - view.inseam.crotch.y,
      source: combineRecoveryHumanPhotoSource(
        view.inseam.crotch.source,
        view.inseam.malleolus.source,
      ),
      path: path + ".inseam.crotch.y",
    });
  for (const [index, width] of view.widths.entries())
    marks.push({
      field: width.field,
      pixels: width.right - width.left,
      source: width.source,
      path: path + ".widths[" + index + "].right",
    });
  return marks;
}
