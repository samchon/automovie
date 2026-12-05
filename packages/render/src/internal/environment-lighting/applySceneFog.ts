import type { IAutoMovieFog } from "@automovie/interface";
import * as THREE from "three";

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
