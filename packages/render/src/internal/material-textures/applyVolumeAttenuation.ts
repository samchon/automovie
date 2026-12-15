import type { IAutoMovieMaterial } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/IAutoMovieRenderMaterialShaderSource";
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
  addRenderShaderPatch(material, {
    key: "automovie-absorbing-channel",
    apply(shader: IAutoMovieRenderMaterialShaderSource): void {
      const chunk: string = THREE.ShaderChunk.transmission_pars_fragment
        .replace(
          "vec3 attenuationCoefficient = -log( attenuationColor )",
          `if ( transmissionDistance == 0.0 ) return vec3( 1.0 );
          bvec3 blocked = equal( attenuationColor, vec3( 0.0 ) );
          vec3 attenuationCoefficient = -log( mix( attenuationColor, vec3( 1.0 ), blocked ) )`,
        )
        .replace("return transmittance;", "return mix( transmittance, vec3( 0.0 ), blocked );");
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <transmission_pars_fragment>",
        chunk,
      );
    },
  });
}
