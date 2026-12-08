import { AutoMovieEngineRenderShadow } from "@automovie/engine";
import type { IAutoMovieSceneEnvironment } from "@automovie/interface";
import * as THREE from "three";

/** The renderer shadow map type that draws one scene shadow filter. */
export function rendererShadowType(
  type: IAutoMovieSceneEnvironment["shadows"]["type"],
): THREE.ShadowMapType {
  return AutoMovieEngineRenderShadow.normalizeAutoMovieShadowFilter(type) ===
    "pcf"
    ? THREE.PCFShadowMap
    : THREE.VSMShadowMap;
}
