import * as THREE from "three";

import type { IAutoMovieViewerInspectorSceneHost } from "../../inspector/IAutoMovieViewerInspectorSceneHost";

export function createInspectorCanvasHost(
  canvas: HTMLCanvasElement,
): IAutoMovieViewerInspectorSceneHost {
  const view: Window & typeof globalThis =
    canvas.ownerDocument.defaultView ?? window;
  return {
    createRenderer: (): IAutoMovieViewerInspectorSceneHost.ICreated => {
      const renderer: THREE.WebGLRenderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
      });
      return { renderer, compositor: renderer };
    },
    requestFrame: (callback: (nowMs: number) => void): number =>
      view.requestAnimationFrame(callback),
    cancelFrame: (handle: number): void => view.cancelAnimationFrame(handle),
    openAudio: (): AudioContext => new view.AudioContext(),
    size: (): IAutoMovieViewerInspectorSceneHost.ISize => ({
      width: canvas.clientWidth,
      height: canvas.clientHeight,
      pixelRatio: view.devicePixelRatio,
    }),
  };
}
