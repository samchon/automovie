import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/material/IAutoMovieRenderMaterialShaderPatch";
import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import { editShader } from "../shader-program/editShader";

/** This fragment-only correction preserves vertex positions and coverage. */
export const ABSORBING_CHANNEL_PATCH: IAutoMovieRenderMaterialShaderPatch = Object.freeze({
  key: "automovie-absorbing-channel",
  apply(shader: IAutoMovieRenderMaterialShaderSource): void {
    shader.fragmentShader = editShader(shader.fragmentShader, [
      {
        place: "absorption",
        replace: `if ( transmissionDistance == 0.0 ) return vec3( 1.0 );
        bvec3 blocked = equal( attenuationColor, vec3( 0.0 ) );
        vec3 attenuationCoefficient = -log( mix( attenuationColor, vec3( 1.0 ), blocked ) )`,
      },
      { place: "transmittance", replace: "return mix( transmittance, vec3( 0.0 ), blocked );" },
    ]);
  },
});
