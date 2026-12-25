import type {
  IAutoMovieCompiledEffect,
  IAutoMovieEffectRecipe,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import { addReadableVertexPatch } from "../material-textures/addReadableVertexPatch";
import { copyRenderMaterial } from "../material-textures/copyRenderMaterial";
import { createUnstatedMaterial } from "../material-textures/createUnstatedMaterial";
import { editShader } from "../shader-program/editShader";
import { writeParticleCover } from "./writeParticleCover";

/**
 * The beauty material of an effect's particles, owned by the caller. Its alpha
 * is multiplied by the opacity and the cover of each particle.
 *
 * Particles of one colour that take no light blend over what is behind them.
 * Laid over each other in any order they give the same sum, so they are not
 * sorted. Particles of a stated material hide each other by their depth, and
 * an alpha below one leaves out that share of the pixels, which needs no order
 * either.
 *
 * @param profile Cover of a card, or `null` for a shape.
 * @param resolve Finds a material of the shot by its id.
 */
export function createParticleMaterial(
  effect: IAutoMovieCompiledEffect,
  profile: readonly IAutoMovieEffectRecipe.IParticleCover[] | null,
  resolve: (id: string) => THREE.Material | undefined,
): THREE.Material {
  const { material: cited, color } = effect.recipe.particle;
  let material: THREE.Material;
  if (cited === undefined)
    material = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      depthWrite: false,
    });
  else {
    const stated: THREE.Material | undefined = resolve(cited);
    material = stated === undefined
      ? createUnstatedMaterial(
          `The particles of the effect "${effect.id}", which cite "${cited}",`,
        )
      : copyRenderMaterial(stated);
    material.alphaHash = true;
  }
  if (profile === null) material.side = THREE.DoubleSide;
  // One that has landed lies in the plane of the floor.
  if (effect.recipe.motion.ballistic?.retainStains === true) {
    material.polygonOffset = true;
    material.polygonOffsetFactor = -1;
    material.polygonOffsetUnits = -1;
  }
  const cover: string = writeParticleCover(profile);
  const varyings: string = "varying float vAutomovieOpacity;\nvarying vec2 vAutomovieCard;";
  addReadableVertexPatch(material, {
    key: `automovie-particle:${cover}`,
    apply: (shader: IAutoMovieRenderMaterialShaderSource): void => {
      shader.vertexShader = editShader(shader.vertexShader, [{
        place: "main",
        before: `attribute float automovieOpacity;\n${varyings}`,
        after: "vAutomovieOpacity = automovieOpacity;\nvAutomovieCard = uv;",
      }]);
      shader.fragmentShader = editShader(shader.fragmentShader, [
        { place: "main", before: `${varyings}\n${cover}` },
        {
          place: "alphamap_fragment",
          after: "diffuseColor.a *= vAutomovieOpacity * automovieParticleCover( length( vAutomovieCard - vec2( 0.5 ) ) );",
        },
      ]);
    },
  });
  return material;
}
