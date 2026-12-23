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
): string[] {
  const scale: number = readRasterSheetScale(cellHeight);
  const room: number = Math.max(
    1,
    Math.floor(
      (cellWidth - measureRasterLabel(0).columns * scale) /
        ((RASTER_LABEL_FONT.glyphWidth + RASTER_LABEL_FONT.spacing) * scale),
    ),
  );
  const lines: string[] = [];
  let line: string = "";
  for (const word of spellRasterLabel(caption, RASTER_LABEL_FONT)
    .split(/[ @=]+/u)
    .filter((part: string): boolean => part !== "")) {
    for (let rest: string = word; rest !== ""; ) {
      const joined: string = line === "" ? rest : `${line} ${rest}`;
      if (joined.length <= room) {
        line = joined;
        rest = "";
      } else if (line !== "") {
        lines.push(line);
        line = "";
      } else {
        lines.push(rest.slice(0, room));
        rest = rest.slice(room);
      }
    }
  }
  if (line !== "" || lines.length === 0) lines.push(line);
  return lines;
}
