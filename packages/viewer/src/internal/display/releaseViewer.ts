import {
  AutoMovieRenderSceneRenderMode,
  AutoMovieRenderSceneResource,
  AutoMovieRenderSceneShadow,
} from "@automovie/render";
import * as THREE from "three";

/**
 * Stop a mounted viewer's loop, reset its shadow targets and release its
 * renderer, attempting every step even when an earlier one throws.
 *
 * @param renderer Renderer the viewer owns.
 * @param scene Scene whose shadow targets the renderer allocated.
 * @param stopLoop Stops the animation loop.
 */
export function releaseViewer(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  stopLoop: () => void,
): void {
  AutoMovieRenderSceneRenderMode.restoreState([
    stopLoop,
    (): void => {
      AutoMovieRenderSceneShadow.resetTargets(scene, renderer);
    },
    (): void => {
      AutoMovieRenderSceneResource.releaseRenderer(renderer);
    },
  ]);
}
