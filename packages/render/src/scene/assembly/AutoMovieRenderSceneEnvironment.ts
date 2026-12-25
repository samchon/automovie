import type {
  IAutoMovieFog,
  IAutoMovieSceneEnvironment,
} from "@automovie/interface";
import type * as THREE from "three";

import { applySceneEnvironment as applySceneEnvironmentInternal } from "../../internal/environment-lighting/applySceneEnvironment";
import { applySceneFog as applySceneFogInternal } from "../../internal/environment-lighting/applySceneFog";

/** Film lighting, background and atmosphere on a Three scene. */
export namespace AutoMovieRenderSceneEnvironment {
  /**
   * Use the declared image for light and background, read and turned as the
   * environment states, or the solid background of an environment without one.
   *
   * An image without its texture lights nothing: the background colour is drawn,
   * and the scene names the image as a fault.
   */
  export function applySceneEnvironment(
    scene: THREE.Scene,
    environment: IAutoMovieSceneEnvironment | null | undefined,
    texture?: THREE.Texture,
  ): void {
    applySceneEnvironmentInternal(scene, environment, texture);
  }

  /**
   * Use the declared medium along the ray, or the squared law of the density, and
   * the linear working-space color of the fog.
   */
  export function applySceneFog(
    scene: THREE.Scene,
    fog: IAutoMovieFog | null | undefined,
  ): void {
    applySceneFogInternal(scene, fog);
  }
}
