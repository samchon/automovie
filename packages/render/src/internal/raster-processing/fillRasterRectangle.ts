import type { IAutoMovieRasterImage } from "@automovie/interface";

/**
 * Fill a clamped rectangle of the frame with one opaque colour.
 */
export function fillRasterRectangle(
  raster: IAutoMovieRasterImage,
  x: number,
  y: number,
  width: number,
  height: number,
  rgb: readonly [number, number, number],
): void {
  for (
    let py: number = Math.max(0, y);
    py < Math.min(raster.height, y + height);
    py++
  )
    for (
      let px: number = Math.max(0, x);
      px < Math.min(raster.width, x + width);
      px++
    ) {
      const offset: number = (py * raster.width + px) * 4;
      raster.pixels[offset] = rgb[0];
      raster.pixels[offset + 1] = rgb[1];
      raster.pixels[offset + 2] = rgb[2];
      raster.pixels[offset + 3] = 255;
    }
}
