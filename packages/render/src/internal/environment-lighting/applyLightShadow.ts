import type { IAutoMovieLight } from "@automovie/interface";
import type * as THREE from "three";

import { isDirectionalLight } from "../three-kinds/isDirectionalLight";
import { isPointLight } from "../three-kinds/isPointLight";
import { isSpotLight } from "../three-kinds/isSpotLight";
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
  if (shadow.mapSize.width !== light.shadow.mapSize ||
      shadow.mapSize.height !== light.shadow.mapSize) {
    shadow.map?.dispose();
    shadow.map = null;
    shadow.mapSize.setScalar(light.shadow.mapSize);
  }
  shadow.bias = light.shadow.bias;
  shadow.normalBias = light.shadow.normalBias;
  if (changed || shadow.camera.near !== light.shadow.near || shadow.camera.far !== light.shadow.far) {
    shadow.camera.near = light.shadow.near;
    shadow.camera.far = light.shadow.far;
    shadow.camera.updateProjectionMatrix();
  }
}
