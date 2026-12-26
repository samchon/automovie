import type { AutoMovieViewerDisplay } from "../../display/AutoMovieViewerDisplay";

/**
 * Size of the drawing buffer behind an area of a page: its CSS size times the
 * pixel ratio, rounded down. A picture larger than the limit is drawn whole
 * with fewer pixels.
 *
 * @param area The area and the pixel ratio asked for.
 * @param limit Largest side the graphics device draws, pixels.
 * @returns The size, or null when the area holds no pixel.
 * @throws {Error} When the pixel ratio is not above 0 and below infinity.
 * @reference [three.js](https://github.com/mrdoob/three.js): flooring CSS size times pixel ratio for the drawing buffer
 */
export function planDrawingSize(
  area: AutoMovieViewerDisplay.IDrawingArea,
  limit: number,
): AutoMovieViewerDisplay.IDrawingSize | null {
  const { width, height, pixelRatio } = area;
  if (!Number.isFinite(pixelRatio) || pixelRatio <= 0)
    throw new Error(
      `A picture needs a pixel ratio above 0 and below infinity, but got ${pixelRatio}.`,
    );
  if (!Number.isFinite(width) || !Number.isFinite(height) || !(limit > 0))
    return null;
  const wanted: AutoMovieViewerDisplay.IDrawingExtent = extent(
    width,
    height,
    pixelRatio,
  );
  if (!(wanted.width > 0) || !(wanted.height > 0)) return null;
  if (Math.max(wanted.width, wanted.height) <= limit)
    return { css: { width, height }, pixelRatio, device: wanted, wanted: null };
  const reduced: number = limit / Math.max(width, height);
  const device: AutoMovieViewerDisplay.IDrawingExtent = extent(
    width,
    height,
    reduced,
  );
  return !(device.width > 0) || !(device.height > 0)
    ? null
    : { css: { width, height }, pixelRatio: reduced, device, wanted };
}

function extent(
  width: number,
  height: number,
  ratio: number,
): AutoMovieViewerDisplay.IDrawingExtent {
  return {
    width: Math.floor(width * ratio),
    height: Math.floor(height * ratio),
  };
}
