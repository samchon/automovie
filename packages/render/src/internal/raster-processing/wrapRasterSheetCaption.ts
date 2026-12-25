import type { IAutoMovieRasterLabelFont } from "@automovie/interface";

import { RASTER_LABEL_FONT } from "./RASTER_LABEL_FONT";
import { measureRasterLabel } from "./measureRasterLabel";
import { readRasterSheetScale } from "./readRasterSheetScale";
import { spellRasterLabel } from "./spellRasterLabel";

/**
 * The lines a caption takes under a sheet cell of the given size: its words in
 * order, as many to a line as the stamp fits in the cell's width, a word longer
 * than a line broken across lines.
 *
 * The separators of camera options also separate words, and a character the
 * font lacks takes the room of its spelling.
 */
export function wrapRasterSheetCaption(
  caption: string,
  cellWidth: number,
  cellHeight: number,
  font: IAutoMovieRasterLabelFont = RASTER_LABEL_FONT,
): string[] {
  const scale: number = readRasterSheetScale(cellHeight, font);
  const fits = (text: string): boolean =>
    measureRasterLabel(text, font).columns * scale <= cellWidth;
  const lines: string[] = [];
  let line: string = "";
  for (const word of spellRasterLabel(caption, font)
    .split(/[ @=]+/u)
    .filter((part: string): boolean => part !== "")) {
    if (line !== "" && fits(`${line} ${word}`)) {
      line = `${line} ${word}`;
      continue;
    }
    if (line !== "") lines.push(line);
    line = "";
    // A cell too narrow for one character still takes one to a line.
    for (const character of word) {
      if (line !== "" && !fits(line + character)) {
        lines.push(line);
        line = "";
      }
      line += character;
    }
  }
  if (line !== "" || lines.length === 0) lines.push(line);
  return lines;
}
