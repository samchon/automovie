import type {
  IAutoMovieFog,
  IAutoMovieSceneEnvironment,
} from "@automovie/interface";
import * as THREE from "three";

import { configureEnvironmentTexture } from "./configureEnvironmentTexture";
import { readEnvironmentColorSpace } from "./readEnvironmentColorSpace";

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

/** FogExp2 matches the film's quadratic transmittance law and the color is already linear. */
export function applySceneFog(
  scene: THREE.Scene,
  fog: IAutoMovieFog | null | undefined,
): void {
  if (fog === null || fog === undefined) {
    scene.fog = null;
    return;
  }
  const built: THREE.FogExp2 = new THREE.FogExp2(0x000000, fog.density);
  built.color.setRGB(fog.color.r, fog.color.g, fog.color.b);
  scene.fog = built;
}

/*
 * Choose the environment color-space convention from decoded texture storage.
 *
 * Unsigned-byte textures are treated as sRGB; all other component types are
 * treated as linear. The decoder must supply data consistent with that
 * convention. Storage type alone does not establish an image's color profile,
 * transfer function or physical radiance, and this helper inspects none of
 * those properties. Material bindings have their own color-space role.
 */
function environmentColorSpace(texture: THREE.Texture): THREE.ColorSpace {
  return readEnvironmentColorSpace(texture) === "srgb"
    ? THREE.SRGBColorSpace
    : THREE.LinearSRGBColorSpace;
}
