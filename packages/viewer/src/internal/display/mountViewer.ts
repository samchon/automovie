import {
  AutoMovieRenderSceneRenderMode,
  AutoMovieRenderSceneResource,
  AutoMovieRenderSceneShadow,
  AutoMovieRenderStrands,
} from "@automovie/render";
import * as THREE from "three";

import type { AutoMovieViewer } from "../../mount/AutoMovieViewer";
import { createViewportFollower } from "./createViewportFollower";
import { releaseViewer } from "./releaseViewer";
import { runViewerMount } from "./runViewerMount";

/**
 * Mount a WebGL viewer on a canvas and run its frame loop on the browser's
 * animation frames. A failure while mounting releases what was created.
 *
 * @param canvas Canvas to draw into.
 * @param scene Scene to render.
 * @param camera Camera whose aspect follows the canvas.
 * @param onFrame Producer called with each frame's scene seconds.
 * @param options Graphics context and frame producer settings.
 * @returns The handle that controls and releases the mount.
 */
export function mountViewer(
  canvas: HTMLCanvasElement,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  onFrame: AutoMovieViewer.FrameProducer,
  options?: AutoMovieViewer.IMountOptions,
): AutoMovieViewer.IHandle {
  const renderer: THREE.WebGLRenderer = new THREE.WebGLRenderer({
    canvas,
    antialias: options?.antialias ?? true,
    preserveDrawingBuffer: options?.preserveDrawingBuffer ?? false,
  });
  try {
    const follow: ReturnType<typeof createViewportFollower> =
      createViewportFollower({ renderer, camera });
    return {
      renderer,
      ...runViewerMount({
        canvas,
        scene,
        camera,
        onFrame,
        options,
        follow: (): ReturnType<typeof follow> =>
          follow({
            width: canvas.clientWidth,
            height: canvas.clientHeight,
            pixelRatio: options?.pixelRatio ?? window.devicePixelRatio,
          }),
        render: (): void => {
          AutoMovieRenderSceneRenderMode.guardRetirement(scene);
          AutoMovieRenderSceneShadow.guardRetirement(scene, renderer);
          AutoMovieRenderStrands.draw(scene, (): void =>
            renderer.render(scene, camera),
          );
        },
        release: (stopLoop: () => void): void =>
          releaseViewer(renderer, scene, stopLoop),
        frames: {
          request: (frame: (nowMs: number) => void): number =>
            requestAnimationFrame(frame),
          cancel: (id: number): void => cancelAnimationFrame(id),
        },
      }),
    };
  } catch (error) {
    AutoMovieRenderSceneRenderMode.restoreState(
      [
        (): void => {
          AutoMovieRenderSceneResource.releaseRenderer(renderer);
        },
      ],
      { error },
    );
  }
}
