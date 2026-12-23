import * as THREE from "three";

import type { AutoMovieViewerDisplay } from "../../display/AutoMovieViewerDisplay";
import { fitDrawingBuffer } from "./fitDrawingBuffer";

/**
 * Keep a renderer's drawing buffer and a camera's aspect on an area of a page.
 *
 * An area without a pixel changes neither, so the picture comes back as it was.
 *
 * @param request Renderer and perspective camera to keep in step.
 * @returns A function that takes the area as it is now, sizes the buffer when
 *   the area, the pixel ratio or the renderer's own size changed, and tells the
 *   size drawn with, null for none, and whether buffer or projection changed.
 */
export function createViewportFollower(
  request: AutoMovieViewerDisplay.IViewportResizeRequest,
): (area: AutoMovieViewerDisplay.IDrawingArea) => IFollowed {
  const { renderer, camera } = request;
  const held: THREE.Vector2 = new THREE.Vector2();
  let asked: AutoMovieViewerDisplay.IDrawingArea | undefined;
  let size: AutoMovieViewerDisplay.IDrawingSize | null = null;
  return (area: AutoMovieViewerDisplay.IDrawingArea): IFollowed => {
    renderer.getSize(held);
    const { x, y }: THREE.Vector2 = held;
    const ratio: number = renderer.getPixelRatio();
    if (
      size === null ||
      asked === undefined ||
      asked.width !== area.width ||
      asked.height !== area.height ||
      asked.pixelRatio !== area.pixelRatio ||
      x !== area.width ||
      y !== area.height ||
      ratio !== size.pixelRatio
    ) {
      size = fitDrawingBuffer(
        area,
        renderer.getContext?.() ?? null,
        (width: number, height: number, pixelRatio: number): void =>
          renderer.setDrawingBufferSize(width, height, pixelRatio),
      );
      asked = { ...area };
    }
    if (size === null) return { size, changed: false };
    const aspect: number = area.width / area.height;
    const changed: boolean =
      x !== area.width ||
      y !== area.height ||
      ratio !== size.pixelRatio ||
      camera.aspect !== aspect;
    if (changed) {
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
    }
    return { size, changed };
  };
}

/** What following an area came to. */
interface IFollowed {
  /** The size drawn with, or null when there is nothing to draw on. */
  readonly size: AutoMovieViewerDisplay.IDrawingSize | null;

  /** Whether the drawing buffer or the projection changed. */
  readonly changed: boolean;
}
