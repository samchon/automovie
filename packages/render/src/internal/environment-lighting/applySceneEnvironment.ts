import type { IAutoMovieSceneEnvironment } from "@automovie/interface";
import * as THREE from "three";

import { configureEnvironmentTexture } from "./configureEnvironmentTexture";
import { environmentColorSpace } from "./environmentColorSpace";

/** A resolved image drives both environment and background with one shared rotation. */
export function applySceneEnvironment(
  scene: THREE.Scene,
  environment: IAutoMovieSceneEnvironment | null | undefined,
  texture?: THREE.Texture,
): void {
  if (environment === null || environment === undefined) {
    scene.environment = null;
    scene.background = null;
    return;
  }
  if (environment.image !== null && texture !== undefined) {
    configureEnvironmentTexture(texture, environmentColorSpace(texture));
    scene.environment = texture;
    scene.background = texture;
  } else {
    scene.environment = null;
    scene.background =
      environment.background === null
        ? null
        : new THREE.Color(
            environment.background.r,
            environment.background.g,
            environment.background.b,
          );
  }
  scene.environmentIntensity = environment.intensity;
  scene.environmentRotation.set(
    0,
    (environment.rotationDeg * Math.PI) / 180,
    0,
  );
  scene.backgroundRotation.copy(scene.environmentRotation);
}
