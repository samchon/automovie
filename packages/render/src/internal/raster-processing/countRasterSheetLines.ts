import type { IAutoMovieRasterLabelFont } from "@automovie/interface";

import { wrapRasterSheetCaption } from "./wrapRasterSheetCaption";

/**
 * The most lines any of the captions takes under a sheet cell of the given
 * size, at least one, which a sheet's strip must hold.
 */
export function countRasterSheetLines(
  captions: readonly string[],
  cellWidth: number,
  cellHeight: number,
  font?: IAutoMovieRasterLabelFont,
): number {
  let most: number = 1;
  for (const caption of captions)
    most = Math.max(
      most,
      wrapRasterSheetCaption(caption, cellWidth, cellHeight, font).length,
    );
  return most;
}
