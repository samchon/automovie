import type * as THREE from "three";

import type { IAutoMovieViewerInspectorSceneHost } from "../../inspector/IAutoMovieViewerInspectorSceneHost";
import { fitDrawingBuffer } from "../display/fitDrawingBuffer";
import { planDrawingSize } from "../display/planDrawingSize";
import { readDrawingLimit } from "../display/readDrawingLimit";
import type { IInspectorLive } from "./IInspectorLive";
import { assertInspectorSupersample } from "./assertInspectorSupersample";

/**
 * Give the canvas drawn on `asked` pixels per side of a pixel of the picture,
 * or the most the graphics device and the browser give whole. A mount that has
 * been asked for the same before keeps its canvas.
 *
 * With a pixel ratio that is no whole number the canvas can be up to `asked` - 1
 * pixels wider and higher than the picture needs; they lie outside it.
 */
export function sizeInspectorRaster(
  now: ISizeInspectorRasterMount,
  asked: number,
): void {
  if (now.raster?.asked === asked) return;
  assertInspectorSupersample(asked);
  const { css, pixelRatio } = now.drawing!;
  const context: WebGLRenderingContext | WebGL2RenderingContext | null = now.compositor?.getContext() ?? null;
  now.raster = undefined;
  function set(width: number, height: number, ratio: number): void {
    now.renderer.setPixelRatio(ratio);
    now.renderer.setSize(width, height, false);
  }
  if (asked > 1) {
    const limit: number = context === null ? Infinity : readDrawingLimit(context);
    // Both floored dimensions increase monotonically. A reduced buffer rules
    // out that side and every larger one, without trying them one by one.
    let low: number = 1;
    let high: number = asked;
    let side: number = asked;
    let applied: number = 0;
    let best: ReturnType<typeof planDrawingSize> = null;
    while (low < high) {
      const size: ReturnType<typeof planDrawingSize> = planDrawingSize(
        { ...css, pixelRatio: pixelRatio * side }, limit,
      );
      if (size !== null && size.wanted === null) {
        set(css.width, css.height, size.pixelRatio);
        applied = side;
        if (context === null || (
          context.drawingBufferWidth >= size.device.width &&
          context.drawingBufferHeight >= size.device.height
        )) {
          low = side;
          best = size;
        }
        else high = side - 1;
      } else high = side - 1;
      side = low + Math.ceil((high - low) / 2);
    }
    if (best !== null) {
      if (applied !== low) set(css.width, css.height, best.pixelRatio);
      now.raster = { asked, side: low, ...best.device };
      return;
    }
  }
  const given: ReturnType<typeof fitDrawingBuffer> = fitDrawingBuffer({ ...css, pixelRatio }, context, set);
  if (given === null) throw new Error("The drawing buffer cannot hold a picture.");
  now.raster = { asked, side: 1, ...given.device };
}

/** The part of a mount `sizeInspectorRaster` reads and keeps. */
interface ISizeInspectorRasterMount extends Pick<
  IInspectorLive,
  "drawing" | "raster"
> {
  /** The renderer whose canvas is drawn on. */
  readonly renderer: Pick<
    IAutoMovieViewerInspectorSceneHost.IRenderer,
    "setPixelRatio" | "setSize"
  >;

  /** The same renderer when it is a WebGL one, whose context has limits. */
  readonly compositor: Pick<THREE.WebGLRenderer, "getContext"> | null;
}
