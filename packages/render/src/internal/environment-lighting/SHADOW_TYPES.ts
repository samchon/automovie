import type { IAutoMovieSceneShadows } from "@automovie/interface";
import * as THREE from "three";

/**
 * The shadow map type of three.js behind each scene shadow filter. The soft one
 * is its plain depth map, read by `installSoftShadows`.
 */
export const SHADOW_TYPES: Readonly<
  Record<IAutoMovieSceneShadows["type"], THREE.ShadowMapType>
> = {
  pcf: THREE.PCFShadowMap,
  vsm: THREE.VSMShadowMap,
  soft: THREE.BasicShadowMap,
};
