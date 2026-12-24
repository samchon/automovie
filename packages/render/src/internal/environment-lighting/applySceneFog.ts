import type { IAutoMovieFog } from "@automovie/interface";
import * as THREE from "three";

import { installMediumFog } from "./installMediumFog";

/**
 * Draw the fog of a scene by the law that film measures it with,
 * `AutoMovieFilmLighting.transmittance`: a declared medium along the ray, or the
 * squared law over the depth, which is FogExp2. The color is already linear.
 */
export function applySceneFog(
  scene: THREE.Scene,
  fog: IAutoMovieFog | null | undefined,
): void {
  const loss: number | undefined = fog?.medium &&
    fog.medium.absorption + fog.medium.scattering;
  // A medium that takes no light is clear air.
  if (fog === null || fog === undefined || loss === 0) {
    scene.fog = null;
    return;
  }
  const color: THREE.Color = new THREE.Color().setRGB(
    fog.color.r,
    fog.color.g,
    fog.color.b,
  );
  if (loss === undefined) {
    const squared: THREE.FogExp2 = new THREE.FogExp2(0x000000, fog.density);
    squared.color.copy(color);
    scene.fog = squared;
    return;
  }
  installMediumFog();
  const medium: THREE.Fog = new THREE.Fog(0x000000, -loss, 0);
  medium.color.copy(color);
  scene.fog = medium;
}
