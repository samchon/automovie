import type { IAutoMovieSceneEnvironment } from "@automovie/interface";
import * as THREE from "three";

import { configureEnvironmentTexture } from "./configureEnvironmentTexture";
import { decodeSrgbTexels } from "./decodeSrgbTexels";
import { readEnvironmentColorSpace } from "./readEnvironmentColorSpace";

/**
 * Light and back a scene by its environment. A resolved image drives both with
 * one shared rotation; an environment without an image has its background only.
 *
 * @throws When the environment names an image and no texture is given.
 */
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
  if (environment.image !== null) {
    if (texture === undefined)
      throw new Error(
        `The scene's environment image "${environment.image}" was not loaded.`,
      );
    const srgb: boolean =
      readEnvironmentColorSpace(texture, environment.imageColorSpace) ===
      "srgb";
    const encoded: boolean = srgb && texture.type !== THREE.UnsignedByteType;
    // The device decodes bytes; deeper samples are decoded here.
    if (encoded) decodeSrgbTexels(texture);
    configureEnvironmentTexture(
      texture,
      srgb && !encoded ? THREE.SRGBColorSpace : THREE.LinearSRGBColorSpace,
    );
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
  const yaw: number = (environment.rotationDeg * Math.PI) / 180;
  const { rotation }: IAutoMovieSceneEnvironment = environment;
  if (rotation === null || rotation === undefined)
    scene.environmentRotation.set(0, yaw, 0);
  else
    scene.environmentRotation.setFromQuaternion(
      new THREE.Quaternion(rotation.x, rotation.y, rotation.z, rotation.w).multiply(
        new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw),
      ),
    );
  scene.backgroundRotation.copy(scene.environmentRotation);
}
