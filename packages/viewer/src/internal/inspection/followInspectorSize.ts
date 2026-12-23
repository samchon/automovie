import type * as THREE from "three";

import type { IAutoMovieViewerInspectorSceneHost } from "../../inspector/IAutoMovieViewerInspectorSceneHost";
import { fitDrawingBuffer } from "../display/fitDrawingBuffer";
import type { IInspectorLive } from "./IInspectorLive";

/**
 * Follow the host's drawing size.
 *
 * When it differs from the size last followed and holds a pixel, the renderer's
 * drawing buffer is resized, the canvas's layout is left to the page, and the
 * mount is marked for a redraw. The mount keeps the numbers of the buffer that
 * was given, and every picture and target takes its size from them.
 *
 * @param now The mount's renderer, its size and redraw state.
 * @param size The host's drawing size.
 * @returns Whether there is something to draw on.
 * @throws {Error} When the host's pixel ratio is not above 0 and below infinity.
 */
export function followInspectorSize(
  now: IFollowInspectorSizeMount,
  size: IAutoMovieViewerInspectorSceneHost.ISize,
): boolean {
  if (
    now.size !== undefined &&
    now.size.width === size.width &&
    now.size.height === size.height &&
    now.size.pixelRatio === size.pixelRatio
  )
    return true;
  const drawing: ReturnType<typeof fitDrawingBuffer> = fitDrawingBuffer(
    size,
    now.compositor?.getContext() ?? null,
    (width: number, height: number, pixelRatio: number): void => {
      now.renderer.setPixelRatio(pixelRatio);
      now.renderer.setSize(width, height, false);
    },
  );
  if (drawing === null) return false;
  now.size = size;
  now.drawing = drawing;
  now.raster = { asked: 1, side: 1, ...drawing.device };
  now.dirty = true;
  return true;
}

/** The part of a mount `followInspectorSize` reads and keeps. */
interface IFollowInspectorSizeMount extends Pick<
  IInspectorLive,
  "size" | "drawing" | "raster" | "dirty"
> {
  /** The renderer whose drawing buffer follows the size. */
  readonly renderer: Pick<
    IAutoMovieViewerInspectorSceneHost.IRenderer,
    "setPixelRatio" | "setSize"
  >;

  /** The same renderer when it is a WebGL one, whose context has limits. */
  readonly compositor: Pick<THREE.WebGLRenderer, "getContext"> | null;
}
