import * as THREE from "three";

import { isWebGLCubeRenderTarget } from "../three-kinds/isWebGLCubeRenderTarget";
import type { IMediumLightShadow } from "./IMediumLightShadow";

/**
 * The drawn compare cube of a point light, or null.
 */
export function cubeMediumLightShadow(
  light: THREE.PointLight,
): IMediumLightShadow | null {
  const map: THREE.RenderTarget | null = light.castShadow
    ? light.shadow.map
    : null;
  const depth: THREE.DepthTexture | null = map?.depthTexture ?? null;
  if (
    map === null ||
    depth === null ||
    !isWebGLCubeRenderTarget(map) ||
    depth.compareFunction === null
  )
    return null;
  return {
    kind: "point",
    map: depth,
    matrix: new THREE.Matrix4(),
    bias: light.shadow.bias,
    near: light.shadow.camera.near,
    far: light.shadow.camera.far,
  };
}
