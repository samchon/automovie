import type {
  IAutoMovieCaptureBudget,
  IAutoMovieRasterImage,
  IAutoMovieRasterLabelFont,
} from "@automovie/interface";

import type { IRasterSheet } from "./IRasterSheet";
import { RASTER_LABEL_FONT } from "./RASTER_LABEL_FONT";
import { measureRasterSheetCaption } from "./measureRasterSheetCaption";

/**
 * Allocate an empty, opaque black contact sheet of `capacity` cells,
 * `columns` to a row, each cell `cellWidth` × `cellHeight` pixels over a
 * caption strip of `lines` lines.
 *
 * The sheet is as wide as its first row's cells and as tall as its rows. It
 * throws when any size is not positive, and when the sheet would exceed 64
 * megapixels.
 */
export function createRasterSheet(
  capacity: number,
  columns: number,
  cellWidth: number,
  cellHeight: number,
  reduction: IAutoMovieCaptureBudget["reduction"],
  lines: number,
  font: IAutoMovieRasterLabelFont = RASTER_LABEL_FONT,
): IRasterSheet {
  const strip: number = measureRasterSheetCaption(cellHeight, lines, font);
  if (
    ![capacity, columns, cellWidth, cellHeight, lines].every(
      (value: number): boolean => value > 0,
    )
  )
    throw new Error(
      "Sheet capacity, columns, cell size and caption lines must be positive integers",
    );
  const used: number = Math.min(columns, capacity);
  const width: number = used * cellWidth;
  const height: number = Math.ceil(capacity / used) * (cellHeight + strip);
  if (width * height > 64_000_000)
    throw new Error("Sheet exceeds 64 megapixels");
  const sheet: IAutoMovieRasterImage = {
    width,
    height,
    pixels: new Uint8ClampedArray(width * height * 4),
  };
  for (let offset: number = 3; offset < sheet.pixels.length; offset += 4)
    sheet.pixels[offset] = 255;
  return {
    sheet,
    count: 0,
    capacity,
    columns,
    cellWidth,
    cellHeight,
    strip,
    lines,
    font,
    reduction,
  };
}
