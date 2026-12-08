import type { IAutoMovieRasterImage } from "@automovie/interface";

import type { IRasterSheet } from "./IRasterSheet";
import { readRasterSheetScale } from "./readRasterSheetScale";
import { stampRasterLabel } from "./stampRasterLabel";
import { wrapRasterSheetCaption } from "./wrapRasterSheetCaption";

/**
 * Reduce one picture into a sheet's next cell and write its caption in the
 * dark strip under it.
 *
 * `area` reduction averages every source pixel a cell pixel covers; `nearest`
 * copies the source pixel under the cell pixel's centre. The caption wraps at
 * the cell's width and keeps the strip's first lines; each line is stamped on
 * a band of its own and only its glyph rows are copied, so a line's box never
 * paints over the glyphs of the line above it. It throws when the sheet is
 * full.
 */
export function addRasterSheetFrame(
  sheet: IRasterSheet,
  frame: IAutoMovieRasterImage,
  caption: string,
): void {
  if (sheet.count >= sheet.capacity) throw new Error("The sheet is full");
  const left: number = (sheet.count % sheet.columns) * sheet.cellWidth;
  const top: number =
    Math.floor(sheet.count / sheet.columns) * (sheet.cellHeight + sheet.strip);
  const cell: IAutoMovieRasterImage = {
    width: sheet.cellWidth,
    height: sheet.cellHeight,
    pixels: new Uint8ClampedArray(sheet.cellWidth * sheet.cellHeight * 4),
  };
  if (sheet.reduction === "nearest") {
    for (let y: number = 0; y < sheet.cellHeight; y++) {
      const syRow: number =
        Math.floor(((y + 0.5) * frame.height) / sheet.cellHeight) * frame.width;
      const targetRow: number = y * sheet.cellWidth * 4;
      for (let x: number = 0; x < sheet.cellWidth; x++) {
        const target: number = targetRow + x * 4;
        const source: number =
          (syRow + Math.floor(((x + 0.5) * frame.width) / sheet.cellWidth)) * 4;
        cell.pixels[target] = frame.pixels[source]!;
        cell.pixels[target + 1] = frame.pixels[source + 1]!;
        cell.pixels[target + 2] = frame.pixels[source + 2]!;
        cell.pixels[target + 3] = 255;
      }
    }
  } else {
    for (let y: number = 0; y < sheet.cellHeight; y++) {
      const y0: number = Math.floor((y * frame.height) / sheet.cellHeight);
      const y1: number = Math.max(
        y0 + 1,
        Math.floor(((y + 1) * frame.height) / sheet.cellHeight),
      );
      const targetRow: number = y * sheet.cellWidth * 4;
      for (let x: number = 0; x < sheet.cellWidth; x++) {
        const target: number = targetRow + x * 4;
        const x0: number = Math.floor((x * frame.width) / sheet.cellWidth);
        const x1: number = Math.max(
          x0 + 1,
          Math.floor(((x + 1) * frame.width) / sheet.cellWidth),
        );
        let r: number = 0;
        let g: number = 0;
        let b: number = 0;
        for (let sy: number = y0; sy < y1; sy++) {
          let source: number = (sy * frame.width + x0) * 4;
          const end: number = source + (x1 - x0) * 4;
          while (source < end) {
            r += frame.pixels[source]!;
            g += frame.pixels[source + 1]!;
            b += frame.pixels[source + 2]!;
            source += 4;
          }
        }
        const n: number = (y1 - y0) * (x1 - x0);
        cell.pixels[target] = r / n;
        cell.pixels[target + 1] = g / n;
        cell.pixels[target + 2] = b / n;
        cell.pixels[target + 3] = 255;
      }
    }
  }

  // The caption in a dark strip under the cell, wrapped at the cell's width, one stamp per line.
  const strip: IAutoMovieRasterImage = {
    width: sheet.cellWidth,
    height: sheet.strip,
    pixels: new Uint8ClampedArray(sheet.cellWidth * sheet.strip * 4),
  };
  for (let offset: number = 0; offset < strip.pixels.length; offset += 4) {
    strip.pixels[offset] = 16;
    strip.pixels[offset + 1] = 16;
    strip.pixels[offset + 2] = 16;
    strip.pixels[offset + 3] = 255;
  }
  const scale: number = readRasterSheetScale(sheet.cellHeight);
  const row: number = sheet.cellWidth * 4;
  const band: IAutoMovieRasterImage = {
    width: sheet.cellWidth,
    height: 9 * scale,
    pixels: new Uint8ClampedArray(row * 9 * scale),
  };
  wrapRasterSheetCaption(caption, sheet.cellWidth, sheet.cellHeight)
    .slice(0, sheet.lines)
    .forEach((line: string, index: number): void => {
      for (let offset: number = 0; offset < band.pixels.length; offset += 4) {
        band.pixels[offset] = 16;
        band.pixels[offset + 1] = 16;
        band.pixels[offset + 2] = 16;
        band.pixels[offset + 3] = 255;
      }
      stampRasterLabel(band, line, scale);
      strip.pixels.set(
        band.pixels.subarray(2 * scale * row, 7 * scale * row),
        (index * 6 + 2) * scale * row,
      );
    });
  for (const [picture, offset] of [
    [cell, 0],
    [strip, sheet.cellHeight],
  ] as const)
    for (let y: number = 0; y < picture.height; y++)
      sheet.sheet.pixels.set(
        picture.pixels.subarray(
          y * sheet.cellWidth * 4,
          (y + 1) * sheet.cellWidth * 4,
        ),
        ((top + offset + y) * sheet.sheet.width + left) * 4,
      );
  sheet.count++;
}
