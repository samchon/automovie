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
  const y0: number = Math.max(0, y);
  const y1: number = Math.min(raster.height, y + height);
  const x0: number = Math.max(0, x);
  const x1: number = Math.min(raster.width, x + width);
  if (y0 >= y1 || x0 >= x1) return;
  const pixels: Uint8ClampedArray = raster.pixels;
  const rowStride: number = raster.width * 4;
  const spanBytes: number = (x1 - x0) * 4;
  const r: number = rgb[0];
  const g: number = rgb[1];
  const b: number = rgb[2];
  let rowStart: number = y0 * rowStride + x0 * 4;
  for (let py: number = y0; py < y1; ++py) {
    const end: number = rowStart + spanBytes;
    for (let offset: number = rowStart; offset < end; offset += 4) {
      pixels[offset] = r;
      pixels[offset + 1] = g;
      pixels[offset + 2] = b;
      pixels[offset + 3] = 255;
    }
    rowStart += rowStride;
  }
}
