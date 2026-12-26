import type * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import { addReadableVertexPatch } from "../material-textures/addReadableVertexPatch";
import type { ISparseMorphUniforms } from "./ISparseMorphUniforms";
import { SPARSE_MORPH_SHADER_KEY } from "./SPARSE_MORPH_SHADER_KEY";
import { SPARSE_MORPH_UNIFORMS } from "./SPARSE_MORPH_UNIFORMS";
import { addDrawBinding } from "./addDrawBinding";
import { applySparseMorphVertex } from "./applySparseMorphVertex";
import { createSparseMorphBinding } from "./createSparseMorphBinding";
import { createSparseMorphUniforms } from "./createSparseMorphUniforms";
import { releaseSparseMorphInfluences } from "./releaseSparseMorphInfluences";

/**
 * Patch a material to evaluate CSR sparse GPU morph targets and bind each
 * drawn mesh's layout and live influences before draw (#5149).
 *
 * Multiple morph regions and model instances share one material and one
 * program; each draw binds its own geometry's tables. Uniform holders
 * live in a non-enumerable symbol slot rather than `material.userData` so `Material.clone()` and
 * `Material.toJSON()` never serialize live textures or block re-patching a
 * cloned material. Idempotent per material.
 */
export function applySparseMorphMaterial(material: THREE.Material): void {
  if (SPARSE_MORPH_UNIFORMS.has(material)) return;
  const uniforms: ISparseMorphUniforms = createSparseMorphUniforms();
  SPARSE_MORPH_UNIFORMS.set(material, uniforms);
  material.addEventListener("dispose", (): void =>
    releaseSparseMorphInfluences(uniforms),
  );
  addReadableVertexPatch(material, {
    key: SPARSE_MORPH_SHADER_KEY,
    uniforms: { ...uniforms },
    apply: (shader: IAutoMovieRenderMaterialShaderSource): void => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = applySparseMorphVertex(shader.vertexShader);
    },
  });
  addDrawBinding(material, createSparseMorphBinding(uniforms));
}
