import type {
  IAutoMovieRasterImage,
  IAutoMovieRasterPoint,
} from "@automovie/interface";

import { fillRasterRectangle } from "./fillRasterRectangle";
import { RASTER_LABEL_GLYPHS } from "./RASTER_LABEL_GLYPHS";
import { readRasterLabelBox } from "./readRasterLabelBox";

/**
 * Burn a short caption, such as a film second or a mark's label, into a
 * picture, white on a dark box, so a thumbnail on a contact sheet still says
 * which moment it shows and a mark says what it is.
 *
 * The box is the rectangle {@link readRasterLabelBox} gives: its top-left
 * corner goes at `at`, the picture's top-left corner when omitted, moved left
 * and up as far as needed to keep the box inside the picture. The built-in
 * 3 × 5 pixel font covers digits, `.`, `:`, `-`, `/`, space and lower-case
 * `a`–`z`; other characters draw as blanks. `scale` enlarges each font pixel
 * to a square of that many pixels.
 */
export function stampRasterLabel(
  raster: IAutoMovieRasterImage,
  text: string,
  scale: number,
  at: IAutoMovieRasterPoint = { x: 0, y: 0 },
): void {
  const pad: number = scale * 2;
  const { left, top, width, height } = readRasterLabelBox(
    raster,
    text,
    scale,
    at,
  );
  fillRasterRectangle(raster, left, top, width, height, [16, 16, 16]);
  for (const [n, character] of [...text.toLowerCase()].entries()) {
    const rows: readonly number[] = RASTER_LABEL_GLYPHS[character] ?? [
      0, 0, 0, 0, 0,
    ];
    for (let row: number = 0; row < 5; row++)
      for (let column: number = 0; column < 3; column++)
        if ((rows[row]! >> (2 - column)) & 1)
          fillRasterRectangle(
            raster,
            left + pad + (n * 4 + column) * scale,
            top + pad + row * scale,
            scale,
            scale,
            [255, 255, 255],
          );
  }
}
