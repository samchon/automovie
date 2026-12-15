import type { IAutoMovieMaterial } from "@automovie/interface";
import * as THREE from "three";

import { ABSORBING_CHANNEL_PATCH } from "./ABSORBING_CHANNEL_PATCH";
import { addRenderShaderPatch } from "./addRenderShaderPatch";

/**
 * Bind KHR_materials_volume transmittance at the authored distance.
 *
 * Three r187 takes log(color), undefined at zero. A fully absorbing channel
 * passes white through a zero-length path and nothing through a positive one.
 * Retain Three's transmission sampling, lighting and output composition.
 */
export function applyVolumeAttenuation(
  material: THREE.MeshPhysicalMaterial,
  volume: IAutoMovieMaterial.IVolumeAttenuation,
): void {
  const { r, g, b } = volume.color;
  material.attenuationColor = new THREE.Color(r, g, b);
  material.attenuationDistance = volume.distance;
  if (r > 0 && g > 0 && b > 0) return;
  addRenderShaderPatch(material, ABSORBING_CHANNEL_PATCH);
}
