import * as THREE from "three";

import { FittedSunShadow } from "../environment-lighting/FittedSunShadow";
import type { ILightKind } from "../light-kinds/ILightKind";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import { isWebGLCubeRenderTarget } from "../three-kinds/isWebGLCubeRenderTarget";
import type { IMediumLightShadow } from "./IMediumLightShadow";

/**
 * The shadow map the renderer drew for a light, or null for a light that casts
 * none or whose map holds other views than its kind.
 *
 * The map itself tells how to read it: a comparing depth is filtered by
 * comparison, a plain depth beside two colour channels carries the moments of
 * the variance filter, and any other plain depth is compared directly.
 */
export function readMediumLightShadow(
  light: THREE.Light,
  kind: ILightKind,
): IMediumLightShadow | null {
  const caster: ILightKind.Caster | null = kind.caster(light);
  if (caster === null || !caster.castShadow) return null;
  const { shadow }: ILightKind.Caster = caster;
  const { map }: ILightKind.Caster["shadow"] = shadow;
  if (map === null || isWebGLCubeRenderTarget(map) !== (kind.faces === 6))
    return null;
  const depth: THREE.DepthTexture | null = map.depthTexture;
  const compares: boolean = depth !== null && depth.compareFunction !== null;
  const moments: boolean = map.texture.format === THREE.RGFormat;
  if (kind.faces === 6 && moments) return null;
  const texture: THREE.Texture | null = moments ? map.texture : depth;
  if (texture === null) return null;
  // The caster of a panel is a light of its own beneath it.
  if (caster !== light) updateWorldPlacement(caster);
  return {
    kind:
      kind.faces === 6
        ? compares ? "point" : "cube"
        : moments ? "vsm" : compares ? "pcf" : "basic",
    map: texture,
    position: new THREE.Vector3().setFromMatrixPosition(caster.matrixWorld),
    views:
      kind.faces === 6
        ? []
        : shadow instanceof FittedSunShadow
          ? shadow.views()
          : [{ matrix: shadow.matrix.clone(), tile: new THREE.Vector4(0, 0, 1, 1) }],
    bias: shadow.bias,
    near: shadow.camera.near,
    far: shadow.camera.far,
  };
}
