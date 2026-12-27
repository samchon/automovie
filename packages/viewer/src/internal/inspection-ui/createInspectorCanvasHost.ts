import {
  AutoMovieRenderBudgetPreflight,
  AutoMovieRenderSceneOrder,
  AutoMovieRenderSceneRenderMode,
  AutoMovieRenderSceneResource,
} from "@automovie/render";
import * as THREE from "three";

import type { IAutoMovieViewerInspectorSceneHost } from "../../inspector/IAutoMovieViewerInspectorSceneHost";
import { createInspectorDrawingPage } from "./createInspectorDrawingPage";
import { ownOpeningTextures } from "./ownOpeningTextures";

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
  let allocations: IAutoMovieViewerInspectorSceneHost.ICreated["allocations"];
  return {
    createRenderer: (
      measure = false,
    ): IAutoMovieViewerInspectorSceneHost.ICreated => {
      drawn ??= canvas.ownerDocument.createElement("canvas");
      const page: IAutoMovieViewerInspectorSceneHost.IPage =
        createInspectorDrawingPage(canvas, drawn);
      if (measure && !allocations) {
        const context = drawn.getContext("webgl2", { alpha: true, antialias: false });
        if (!context)
          throw new Error("Unable to create the inspector WebGL2 context");
        allocations = AutoMovieRenderBudgetPreflight.recordAllocations(context);
        drawn.addEventListener("webglcontextlost", allocations.clear);
      }
      const opening = allocations && ownOpeningTextures(drawn.getContext("webgl2")!, allocations, drawn);
      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ canvas: drawn, antialias: false });
      } catch (error) {
        if (!opening) throw error;
        return AutoMovieRenderSceneRenderMode.restoreState([opening.finish()], { error });
      }
      if (opening) {
        const release = opening.finish();
        const dispose = renderer.dispose.bind(renderer);
        renderer.dispose = (): void => AutoMovieRenderSceneRenderMode.restoreState([dispose, release]);
      }
      try {
        AutoMovieRenderSceneOrder.sortByDepth(renderer);
        return { renderer, compositor: renderer, page, ...(measure && allocations && { allocations }) };
      } catch (error) {
        return AutoMovieRenderSceneRenderMode.restoreState(
          [(): void => AutoMovieRenderSceneResource.releaseRenderer(renderer)],
          { error },
        );
      }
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
      if (allocations) {
        released?.removeEventListener("webglcontextlost", allocations.clear);
        allocations.clear();
        allocations = undefined;
      }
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
