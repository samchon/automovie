import * as THREE from "three";

import type { IMediumLightShadow } from "./IMediumLightShadow";

/**
 * The drawn flat shadow of a directional or spot light, or null.
 */
export function flatMediumLightShadow(
  light: THREE.DirectionalLight | THREE.SpotLight,
): IMediumLightShadow | null {
  const map: THREE.RenderTarget | null = light.castShadow
    ? light.shadow.map
    : null;
  if (map === null) return null;
  const depth: THREE.DepthTexture | null = map.depthTexture;
  const kind: "pcf" | "vsm" | "basic" =
    map.texture.format === THREE.RGFormat
      ? "vsm"
      : depth !== null && depth.compareFunction !== null
        ? "pcf"
        : "basic";
  const texture: THREE.Texture | null = kind === "vsm" ? map.texture : depth;
  if (texture === null) return null;
  return {
    kind,
    map: texture,
    matrix: light.shadow.matrix.clone(),
    bias: light.shadow.bias,
    near: light.shadow.camera.near,
    far: light.shadow.camera.far,
  };
}
