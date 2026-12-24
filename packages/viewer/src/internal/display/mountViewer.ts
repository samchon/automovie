import {
  AutoMovieRenderInspectionCamera,
  AutoMovieRenderSceneOrder,
  AutoMovieRenderSceneRenderMode,
  AutoMovieRenderSceneResource,
  AutoMovieRenderSceneShadow,
  AutoMovieRenderStrands,
} from "@automovie/render";
import * as THREE from "three";

import type { AutoMovieViewerDisplay } from "../../display/AutoMovieViewerDisplay";
import type { AutoMovieViewer } from "../../mount/AutoMovieViewer";
import { createViewportFollower } from "./createViewportFollower";
import { drawPictureArea } from "./drawPictureArea";
import { planPictureArea } from "./planPictureArea";
import { readViewportCamera } from "./readViewportCamera";
import { refuseCamera } from "./refuseCamera";
import { releaseViewer } from "./releaseViewer";
import { runViewerMount } from "./runViewerMount";

/**
 * Mount a WebGL viewer on a canvas and run its frame loop on the browser's
 * animation frames. A failure while mounting releases what was created.
 *
 * @param canvas Canvas to draw into.
 * @param scene Scene to render.
 * @param given Camera that follows the canvas, alone or with its own resizer.
 * @param onFrame Producer called with each frame's scene seconds.
 * @param options Graphics context and frame producer settings.
 * @returns The handle that controls and releases the mount.
 */
export function mountViewer(
  canvas: HTMLCanvasElement,
  scene: THREE.Scene,
  given: THREE.Camera | AutoMovieViewerDisplay.IViewportCamera,
  onFrame: AutoMovieViewer.FrameProducer,
  options?: AutoMovieViewer.IMountOptions,
): AutoMovieViewer.IHandle {
  const renderer: THREE.WebGLRenderer = new THREE.WebGLRenderer({
    canvas,
    antialias: options?.antialias ?? true,
    preserveDrawingBuffer: options?.preserveDrawingBuffer ?? false,
  });
  AutoMovieRenderSceneOrder.sortByDepth(renderer);
  try {
    const viewed: AutoMovieViewerDisplay.IViewportCamera =
      readViewportCamera(given);
    const { camera }: typeof viewed = viewed;
    const follow: ReturnType<typeof createViewportFollower> =
      createViewportFollower({ renderer, camera: viewed });
    let told: string | null = null;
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
        render: (): boolean => {
          // The camera may hang on something outside the scene.
          AutoMovieRenderInspectionCamera.updatePlacement(camera);
          const refusal: string | null = refuseCamera(camera);
          if (refusal !== null && options?.onRefused === undefined)
            throw new Error(refusal);
          if (refusal !== told) options?.onRefused?.(refusal);
          told = refusal;
          if (refusal !== null) return false;
          AutoMovieRenderSceneRenderMode.guardRetirement(scene);
          AutoMovieRenderSceneShadow.guardRetirement(scene, renderer);
          drawPictureArea(
            renderer,
            planPictureArea(viewed, canvas.clientWidth, canvas.clientHeight),
            (): void =>
              AutoMovieRenderStrands.draw(scene, (): void =>
                renderer.render(scene, camera),
              ),
          );
          return true;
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
