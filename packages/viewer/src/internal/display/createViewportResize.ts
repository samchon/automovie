import type { AutoMovieViewerDisplay } from "../../display/AutoMovieViewerDisplay";
import { createViewportFollower } from "./createViewportFollower";

/**
 * Create the resizer that keeps a renderer's drawing buffer and a camera's
 * aspect on the viewport. Each call reports whether the raster or projection
 * changed. A viewport without a pixel changes nothing, one larger than the
 * graphics device draws is drawn whole with fewer pixels, and a pixel ratio
 * that scales nothing is refused.
 *
 * @param request Renderer and perspective camera to keep in step.
 * @returns The resizer taking CSS width, height and pixel ratio.
 */
export function createViewportResize(
  request: AutoMovieViewerDisplay.IViewportResizeRequest,
): (width: number, height: number, pixelRatio: number) => boolean {
  const follow: ReturnType<typeof createViewportFollower> =
    createViewportFollower(request);
  return (width: number, height: number, pixelRatio: number): boolean =>
    follow({ width, height, pixelRatio }).changed;
}
