import type { AutoMovieViewerDisplay } from "../../display/AutoMovieViewerDisplay";
import type { IDrawingContext } from "./IDrawingContext";
import { planDrawingSize } from "./planDrawingSize";
import { readDrawingLimit } from "./readDrawingLimit";

/**
 * Size a drawing buffer for an area of a page, within what the graphics device
 * draws and the browser gives.
 *
 * A browser may give a smaller buffer than the canvas asks for. The picture is
 * then sized again to fit it, so the size returned is the one drawn with.
 *
 * @param area The area and the pixel ratio asked for.
 * @param context The canvas's context, or null for a renderer without one.
 * @param set Sizes the buffer in CSS pixels and device pixels per CSS pixel.
 * @returns The size drawn with, or null when there is nothing to draw on.
 */
export function fitDrawingBuffer(
  area: AutoMovieViewerDisplay.IDrawingArea,
  context: IDrawingContext | null,
  set: (width: number, height: number, pixelRatio: number) => void,
): AutoMovieViewerDisplay.IDrawingSize | null {
  if (planDrawingSize(area, Infinity) === null) return null;
  let limit: number = context === null ? Infinity : readDrawingLimit(context);
  for (;;) {
    const size: AutoMovieViewerDisplay.IDrawingSize | null = planDrawingSize(
      area,
      limit,
    );
    if (size === null) return null;
    set(size.css.width, size.css.height, size.pixelRatio);
    if (context === null) return size;
    const given: number = Math.min(
      context.drawingBufferWidth / size.device.width,
      context.drawingBufferHeight / size.device.height,
    );
    if (given >= 1) return size;
    if (!(given > 0)) return null;
    // Each round is at least a pixel smaller, so the search ends.
    const nextLimit: number = Math.floor(
      Math.max(size.device.width, size.device.height) * given,
    );
    if (!(nextLimit > 0) || !(nextLimit < limit)) return null;
    limit = nextLimit;
  }
}
