import type { IAutoMovieRasterImage } from "@automovie/interface";

import type { IRasterSheet } from "./IRasterSheet";
import { RASTER_LABEL_FONT } from "./RASTER_LABEL_FONT";
import { measureRasterLabel } from "./measureRasterLabel";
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
  const cellWidth: number = sheet.cellWidth;
  const cellHeight: number = sheet.cellHeight;
  const sheetWidth: number = sheet.sheet.width;
  const sheetPixels: Uint8ClampedArray = sheet.sheet.pixels;
  const frameWidth: number = frame.width;
  const frameHeight: number = frame.height;
  const framePixels: Uint8ClampedArray = frame.pixels;

  if (frameWidth === cellWidth && frameHeight === cellHeight) {
    for (let y: number = 0; y < cellHeight; ++y) {
      let source: number = y * frameWidth * 4;
      let target: number = ((top + y) * sheetWidth + left) * 4;
      const end: number = source + frameWidth * 4;
      while (source < end) {
        sheetPixels[target] = framePixels[source]!;
        sheetPixels[target + 1] = framePixels[source + 1]!;
        sheetPixels[target + 2] = framePixels[source + 2]!;
        sheetPixels[target + 3] = 255;
        source += 4;
        target += 4;
      }
    }
  } else if (sheet.reduction === "nearest") {
    const sxOffsets: Int32Array = new Int32Array(cellWidth);
    for (let x: number = 0; x < cellWidth; ++x)
      sxOffsets[x] = Math.floor(((x + 0.5) * frameWidth) / cellWidth) * 4;
    for (let y: number = 0; y < cellHeight; ++y) {
      const syRowBytes: number =
        Math.floor(((y + 0.5) * frameHeight) / cellHeight) * frameWidth * 4;
      let target: number = ((top + y) * sheetWidth + left) * 4;
      for (let x: number = 0; x < cellWidth; ++x) {
        const source: number = syRowBytes + sxOffsets[x]!;
        sheetPixels[target] = framePixels[source]!;
        sheetPixels[target + 1] = framePixels[source + 1]!;
        sheetPixels[target + 2] = framePixels[source + 2]!;
        sheetPixels[target + 3] = 255;
        target += 4;
      }
    }
  } else {
    const x0Table: Int32Array = new Int32Array(cellWidth);
    const x1Table: Int32Array = new Int32Array(cellWidth);
    for (let x: number = 0; x < cellWidth; ++x) {
      const x0: number = Math.floor((x * frameWidth) / cellWidth);
      x0Table[x] = x0;
      x1Table[x] = Math.max(
        x0 + 1,
        Math.floor(((x + 1) * frameWidth) / cellWidth),
      );
    }
    const frameStride: number = frameWidth * 4;
    for (let y: number = 0; y < cellHeight; ++y) {
      const y0: number = Math.floor((y * frameHeight) / cellHeight);
      const y1: number = Math.max(
        y0 + 1,
        Math.floor(((y + 1) * frameHeight) / cellHeight),
      );
      const ySpan: number = y1 - y0;
      let target: number = ((top + y) * sheetWidth + left) * 4;
      for (let x: number = 0; x < cellWidth; ++x) {
        const x0: number = x0Table[x]!;
        const x1: number = x1Table[x]!;
        const xSpanBytes: number = (x1 - x0) * 4;
        let r: number = 0;
        let g: number = 0;
        let b: number = 0;
        let rowStart: number = y0 * frameStride + x0 * 4;
        for (let sy: number = y0; sy < y1; ++sy) {
          let source: number = rowStart;
          const end: number = source + xSpanBytes;
          while (source < end) {
            r += framePixels[source]!;
            g += framePixels[source + 1]!;
            b += framePixels[source + 2]!;
            source += 4;
          }
          rowStart += frameStride;
        }
        const n: number = ySpan * (x1 - x0);
        sheetPixels[target] = r / n;
        sheetPixels[target + 1] = g / n;
        sheetPixels[target + 2] = b / n;
        sheetPixels[target + 3] = 255;
        target += 4;
      }
    }
  }

  // The caption in a dark strip under the cell, wrapped at the cell's width, one stamp per line.
  const strip: IAutoMovieRasterImage = {
    width: cellWidth,
    height: sheet.strip,
    pixels: new Uint8ClampedArray(cellWidth * sheet.strip * 4),
  };
  for (let offset: number = 0; offset < strip.pixels.length; offset += 4) {
    strip.pixels[offset] = 16;
    strip.pixels[offset + 1] = 16;
    strip.pixels[offset + 2] = 16;
    strip.pixels[offset + 3] = 255;
  }
  const scale: number = readRasterSheetScale(cellHeight);
  const row: number = cellWidth * 4;
  const { padding, glyphHeight, spacing } = RASTER_LABEL_FONT;
  const bandHeight: number = measureRasterLabel(0).rows * scale;
  const band: IAutoMovieRasterImage = {
    width: cellWidth,
    height: bandHeight,
    pixels: new Uint8ClampedArray(row * bandHeight),
  };
  const wrapped: readonly string[] = wrapRasterSheetCaption(
    caption,
    cellWidth,
    cellHeight,
  );
  const lineLimit: number = Math.min(wrapped.length, sheet.lines);
  for (let index: number = 0; index < lineLimit; ++index) {
    for (let offset: number = 0; offset < band.pixels.length; offset += 4) {
      band.pixels[offset] = 16;
      band.pixels[offset + 1] = 16;
      band.pixels[offset + 2] = 16;
      band.pixels[offset + 3] = 255;
    }
    stampRasterLabel(band, wrapped[index]!, scale);
    strip.pixels.set(
      band.pixels.subarray(
        padding * scale * row,
        (padding + glyphHeight) * scale * row,
      ),
      (index * (glyphHeight + spacing) + padding) * scale * row,
    );
  }
  for (let y: number = 0; y < strip.height; ++y)
    sheetPixels.set(
      strip.pixels.subarray(y * row, (y + 1) * row),
      ((top + cellHeight + y) * sheetWidth + left) * 4,
    );
  sheet.count++;
}
