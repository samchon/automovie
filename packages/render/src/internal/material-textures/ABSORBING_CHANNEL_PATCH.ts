import * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/material/IAutoMovieRenderMaterialShaderPatch";
import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";

/** This fragment-only correction preserves vertex positions and coverage. */
export const ABSORBING_CHANNEL_PATCH: IAutoMovieRenderMaterialShaderPatch = Object.freeze({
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
