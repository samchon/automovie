import type { IAutoMovieEffectRecipe } from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import { addRenderShaderPatch } from "../material-textures/addRenderShaderPatch";
import { editShader } from "../shader-program/editShader";
import type { IVertexDeformation } from "../vertex-deformation/IVertexDeformation";
import { writeParticleCover } from "./writeParticleCover";

/**
 * Cut the cards of an effect to its particles in every pass that gives a
 * pixel to one thing only, such as the mask or the depth.
 *
 * A pixel goes to a particle that takes at least half of the light behind it.
 * Thin haze therefore leaves the pixel to what it veils.
 */
export function createParticleCoverage(
  profile: readonly IAutoMovieEffectRecipe.IParticleCover[] | null,
): IVertexDeformation {
  const cover: string = writeParticleCover(profile);
  const varyings: string = "varying float vAutomovieParticleAlpha;\nvarying vec2 vAutomovieParticleUv;";
  return {
    bounded: true,
    install: (material: THREE.Material): void =>
      addRenderShaderPatch(material, {
        key: `automovie-particle-coverage:${cover}`,
        apply: (shader: IAutoMovieRenderMaterialShaderSource): void => {
          shader.vertexShader = editShader(shader.vertexShader, [{
            place: "main",
            before: `attribute float automovieOpacity;\n${varyings}`,
            after: "vAutomovieParticleAlpha = automovieOpacity;\nvAutomovieParticleUv = uv;",
          }]);
          shader.fragmentShader = editShader(shader.fragmentShader, [{
            place: "main",
            before: `${varyings}\n${cover}`,
            after: "if (vAutomovieParticleAlpha * automovieParticleCover(length(vAutomovieParticleUv - vec2(0.5))) < 0.5) discard;",
          }]);
        },
      }),
  };
}
