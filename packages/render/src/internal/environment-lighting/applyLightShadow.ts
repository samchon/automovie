import type { IAutoMovieLight } from "@automovie/interface";
import type * as THREE from "three";

import { isDirectionalLight } from "../three-kinds/isDirectionalLight";
import { isPointLight } from "../three-kinds/isPointLight";
import { isSpotLight } from "../three-kinds/isSpotLight";

/** Write a staged light's shadow casting and shadow map settings. */
export function applyLightShadow(
  built: THREE.Light,
  light: IAutoMovieLight,
): void {
  built.castShadow = light.castShadow ?? false;
  if (
    light.shadow === undefined ||
    !(
      isDirectionalLight(built) ||
      isPointLight(built) ||
      isSpotLight(built)
    )
  )
    return;
  const shadow:
    | THREE.SpotLightShadow
    | THREE.DirectionalLightShadow
    | THREE.PointLightShadow = built.shadow;
  shadow.mapSize.set(light.shadow.mapSize, light.shadow.mapSize);
  shadow.bias = light.shadow.bias;
  shadow.normalBias = light.shadow.normalBias;
  shadow.camera.near = light.shadow.near;
  shadow.camera.far = light.shadow.far;
  shadow.camera.updateProjectionMatrix();
}
