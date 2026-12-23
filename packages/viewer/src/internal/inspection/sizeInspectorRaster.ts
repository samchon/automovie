import type * as THREE from "three";

import type { IAutoMovieViewerInspectorSceneHost } from "../../inspector/IAutoMovieViewerInspectorSceneHost";
import { fitDrawingBuffer } from "../display/fitDrawingBuffer";
import type { IInspectorLive } from "./IInspectorLive";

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
  const { css, pixelRatio } = now.drawing!;
  for (let side: number = asked; ; --side) {
    const given: ReturnType<typeof fitDrawingBuffer> = fitDrawingBuffer(
      { ...css, pixelRatio: pixelRatio * side },
      now.compositor?.getContext() ?? null,
      (width: number, height: number, ratio: number): void => {
        now.renderer.setPixelRatio(ratio);
        now.renderer.setSize(width, height, false);
      },
    );
    if (side > 1 && (given === null || given.wanted !== null)) continue;
    if (given !== null) now.raster = { asked, side, ...given.device };
    return;
  }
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
