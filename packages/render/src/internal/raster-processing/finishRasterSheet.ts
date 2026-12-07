import type { IAutoMovieRasterImage } from "@automovie/interface";

import type { IRasterSheet } from "./IRasterSheet";

/**
 * A sheet as filled so far, cut to the rows and columns that hold a picture.
 *
 * A full sheet gives its own pixels. A sheet filled short of its capacity gives
 * a new picture as wide as the cells of its first row and as tall as its
 * started rows, with the unfilled cells of a last row left black, so a later
 * add does not change it. It throws when no picture was added.
 */
export function finishRasterSheet(sheet: IRasterSheet): IAutoMovieRasterImage {
  if (sheet.count === 0) throw new Error("The sheet has no frames");
  if (sheet.count === sheet.capacity) return sheet.sheet;
  const width: number = Math.min(sheet.columns, sheet.count) * sheet.cellWidth;
  const height: number =
    Math.ceil(sheet.count / sheet.columns) * (sheet.cellHeight + sheet.strip);
  const pixels: Uint8ClampedArray = new Uint8ClampedArray(width * height * 4);
  for (let y: number = 0; y < height; y++)
    pixels.set(
      sheet.sheet.pixels.subarray(
        y * sheet.sheet.width * 4,
        (y * sheet.sheet.width + width) * 4,
      ),
      y * width * 4,
    );
  return { width, height, pixels };
}
