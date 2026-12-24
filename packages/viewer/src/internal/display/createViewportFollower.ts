import { AutoMovieRenderInspectionCamera } from "@automovie/render";
import * as THREE from "three";

import type { AutoMovieViewerDisplay } from "../../display/AutoMovieViewerDisplay";
import { fitDrawingBuffer } from "./fitDrawingBuffer";
import { readViewportCamera } from "./readViewportCamera";

/**
 * Keep a renderer's drawing buffer and a camera's projection on an area of a
 * page.
 *
 * An area without a pixel changes neither, so the picture comes back as it was.
 * A camera whose owner gives a resizer is left to it. A perspective camera
 * takes the area's aspect, an orthographic one shows more or less to its sides,
 * and any other keeps its projection.
 *
 * @param request Renderer and camera to keep in step.
 * @returns A function that takes the area as it is now, sizes the buffer when
 *   the area, the pixel ratio or the renderer's own size changed, and tells the
 *   size drawn with, null for none, and whether buffer or projection changed.
 */
export function createViewportFollower(
  request: AutoMovieViewerDisplay.IViewportResizeRequest,
): (area: AutoMovieViewerDisplay.IDrawingArea) => IFollowed {
  const { renderer }: typeof request = request;
  const viewed: AutoMovieViewerDisplay.IViewportCamera = readViewportCamera(
    request.camera,
  );
  const held: THREE.Vector2 = new THREE.Vector2();
  let asked: AutoMovieViewerDisplay.IDrawingArea | undefined;
  let size: AutoMovieViewerDisplay.IDrawingSize | null = null;
  let given: THREE.Vector2 | undefined;
  /** Bring the projection to an area, and tell whether it changed. */
  function project({
    width,
    height,
  }: AutoMovieViewerDisplay.IDrawingArea): boolean {
    if (viewed.resize === undefined)
      return AutoMovieRenderInspectionCamera.fitAspect(
        viewed.camera,
        width / height,
      );
    if (given?.x === width && given.y === height) return false;
    viewed.resize(width, height);
    given = new THREE.Vector2(width, height);
    return true;
  }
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
    const projected: boolean = project(area);
    return {
      size,
      changed:
        projected ||
        x !== area.width ||
        y !== area.height ||
        ratio !== size.pixelRatio,
    };
  };
}

/** What following an area came to. */
interface IFollowed {
  /** The size drawn with, or null when there is nothing to draw on. */
  readonly size: AutoMovieViewerDisplay.IDrawingSize | null;

  /** Whether the drawing buffer or the projection changed. */
  readonly changed: boolean;
}
