import type { IAutoMovieLight } from "@automovie/interface";
import type * as THREE from "three";

import { isDirectionalLight } from "../three-kinds/isDirectionalLight";
import { isPointLight } from "../three-kinds/isPointLight";
import { isSpotLight } from "../three-kinds/isSpotLight";
import { SHADOW_MAP_REQUESTS } from "./SHADOW_MAP_REQUESTS";
import { anchorDirectionalShadow } from "./anchorDirectionalShadow";

/** Write a staged light's shadow casting and shadow map settings. */
export function applyLightShadow(
  built: THREE.Light,
  light: IAutoMovieLight,
): void {
  built.castShadow = light.castShadow ?? false;
  const changed: boolean = isDirectionalLight(built) &&
    anchorDirectionalShadow(built, light.shadow?.directional);
  if (changed && light.shadow === undefined && isDirectionalLight(built))
    built.shadow.camera.updateProjectionMatrix();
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
  const requested: number = light.shadow.mapSize;
  if (SHADOW_MAP_REQUESTS.get(shadow) !== requested) {
    SHADOW_MAP_REQUESTS.set(shadow, requested);
    if (
      shadow.mapSize.width !== requested ||
      shadow.mapSize.height !== requested
    ) {
      shadow.map?.dispose();
      shadow.map = null;
      shadow.mapSize.setScalar(requested);
    }
  }
  shadow.bias = light.shadow.bias;
  shadow.normalBias = light.shadow.normalBias;
  if (
    changed ||
    shadow.camera.near !== light.shadow.near ||
    shadow.camera.far !== light.shadow.far
  ) {
    shadow.camera.near = light.shadow.near;
    shadow.camera.far = light.shadow.far;
    shadow.camera.updateProjectionMatrix();
  }
}
