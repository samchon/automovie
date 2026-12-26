import { AutoMovieRenderSceneOrder } from "@automovie/render";
import * as THREE from "three";

import type { IAutoMovieViewerInspectorSceneHost } from "../../inspector/IAutoMovieViewerInspectorSceneHost";
import { createInspectorDrawingPage } from "./createInspectorDrawingPage";

/**
 * Give the scene mount a canvas of a page: pictures are drawn on a canvas beside
 * the page and copied to this one when they are finished.
 *
 * The canvas drawn on is not smoothed, as the draw page's is not. The stages of a
 * picture have the samples of the delivery, so an edge looks the same in both.
 *
 * A page mounts one subject after another, and a browser keeps only a few
 * graphics contexts, so every mount of one host takes the context of the one
 * before. The host's owner disposes the host after its last mount.
 */
export function createInspectorCanvasHost(
  canvas: HTMLCanvasElement,
): IAutoMovieViewerInspectorSceneHost {
  const view: Window & typeof globalThis =
    canvas.ownerDocument.defaultView ?? window;
  let drawn: HTMLCanvasElement | undefined;
  return {
    createRenderer: (): IAutoMovieViewerInspectorSceneHost.ICreated => {
      drawn ??= canvas.ownerDocument.createElement("canvas");
      const page: IAutoMovieViewerInspectorSceneHost.IPage =
        createInspectorDrawingPage(canvas, drawn);
      const renderer: THREE.WebGLRenderer = new THREE.WebGLRenderer({
        canvas: drawn,
        antialias: false,
      });
      AutoMovieRenderSceneOrder.sortByDepth(renderer);
      return { renderer, compositor: renderer, page };
    },
    requestFrame: (callback: (nowMs: number) => void): number =>
      view.requestAnimationFrame(callback),
    cancelFrame: (handle: number): void => view.cancelAnimationFrame(handle),
    openAudio: (): AudioContext => new view.AudioContext(),
    size: (): IAutoMovieViewerInspectorSceneHost.ISize => ({
      width: canvas.clientWidth,
      height: canvas.clientHeight,
      pixelRatio: view.devicePixelRatio,
      caption: readLineHeight(view.getComputedStyle(canvas).lineHeight),
    }),
    dispose: (): void => {
      const released: HTMLCanvasElement | undefined = drawn;
      drawn = undefined;
      released
        ?.getContext("webgl2")
        ?.getExtension("WEBGL_lose_context")
        ?.loseContext();
    },
  };
}

/** A line height in CSS pixels, or 0 where the page's style states none. */
function readLineHeight(text: string): number {
  const height: number = Number.parseFloat(text);
  return height > 0 ? height : 0;
}
