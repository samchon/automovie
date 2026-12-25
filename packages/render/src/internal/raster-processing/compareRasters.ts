import type {
  IAutoMovieRasterComparison,
  IAutoMovieRasterImage,
} from "@automovie/interface";

/**
 * Compare two pictures of one size pixel by pixel, for reading what a
 * correction changed and what it left alone.
 *
 * A pixel is changed when its largest red, green or blue difference exceeds
 * `tolerance`, a byte count that is zero when omitted. The difference image
 * shows the newer picture as grey at half its luma, so the subject stays
 * recognizable, with every changed pixel in magenta.
 *
 * ```ts
 * const difference = AutoMovieRenderPicture.compareRasters(before, after);
 * if (difference.changed > 0) sheet.add(difference.image, "changed");
 * ```
 */
export function compareRasters(
  before: IAutoMovieRasterImage,
  after: IAutoMovieRasterImage,
  tolerance: number = 0,
): IAutoMovieRasterComparison {
  if (before.width !== after.width || before.height !== after.height)
    throw new Error(
      `Compared rasters differ in size: ${before.width}x${before.height} against ${after.width}x${after.height}`,
    );
  const width: number = after.width;
  const height: number = after.height;
  const count: number = width * height;
  const beforePixels: Uint8ClampedArray = before.pixels;
  const afterPixels: Uint8ClampedArray = after.pixels;
  if (beforePixels.length !== count * 4 || afterPixels.length !== count * 4)
    throw new Error("Raster pixels do not match its size");
  if (tolerance < 0)
    throw new Error("Comparison tolerance must be a non-negative number");

  const pixels: Uint8ClampedArray = new Uint8ClampedArray(count * 4);
  let changed: number = 0;
  let maximum: number = 0;
  let left: number = width;
  let top: number = height;
  let right: number = -1;
  let bottom: number = -1;
  let offset: number = 0;
  for (let y: number = 0; y < height; ++y) {
    for (let x: number = 0; x < width; ++x) {
      const r: number = afterPixels[offset]!;
      const g: number = afterPixels[offset + 1]!;
      const b: number = afterPixels[offset + 2]!;
      const dr: number = Math.abs(r - beforePixels[offset]!);
      const dg: number = Math.abs(g - beforePixels[offset + 1]!);
      const db: number = Math.abs(b - beforePixels[offset + 2]!);
      const delta: number = dr >= dg
        ? dr >= db
          ? dr
          : db
        : dg >= db
          ? dg
          : db;
      if (delta > maximum) maximum = delta;
      pixels[offset + 3] = 255;

      // Unchanged: the newer picture, dimmed so the marks stand out.
      if (delta <= tolerance) {
        const grey: number = (0.2126 * r + 0.7152 * g + 0.0722 * b) * 0.5;
        pixels[offset] = grey;
        pixels[offset + 1] = grey;
        pixels[offset + 2] = grey;
      } else {
        // Changed: magenta, and the box grows to hold it.
        pixels[offset] = 255;
        pixels[offset + 2] = 255;
        changed++;
        if (x < left) left = x;
        if (y < top) top = y;
        if (x > right) right = x;
        if (y > bottom) bottom = y;
      }
      offset += 4;
    }
  }
  return {
    image: { width, height, pixels },
    changed,
    ratio: changed / count,
    maximum,
    bounds: changed === 0 ? null : { left, top, right, bottom },
  };
}
