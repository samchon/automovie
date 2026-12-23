import * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import { addReadableVertexPatch } from "../material-textures/addReadableVertexPatch";
import { isMesh } from "../three-kinds/isMesh";
import { isShaderMaterial } from "../three-kinds/isShaderMaterial";
import type { ISparseMorphUniforms } from "./ISparseMorphUniforms";
import { SPARSE_MORPH_MATERIAL_HOOKS } from "./SPARSE_MORPH_MATERIAL_HOOKS";
import { SPARSE_MORPH_SHADER_KEY } from "./SPARSE_MORPH_SHADER_KEY";
import { SPARSE_MORPH_UNIFORMS } from "./SPARSE_MORPH_UNIFORMS";
import { applySparseMorphVertex } from "./applySparseMorphVertex";
import { assertSparseMorphFits } from "./assertSparseMorphFits";
import { createSparseMorphUniforms } from "./createSparseMorphUniforms";
import { releaseSparseMorphInfluences } from "./releaseSparseMorphInfluences";
import { syncSparseMorphUniforms } from "./syncSparseMorphUniforms";

/**
 * Patch a material to evaluate CSR sparse GPU morph targets and bind each
 * drawn mesh's layout and live influences before draw (#5149).
 *
 * Multiple morph regions and multiple live model instances can share one
 * material and one compiled program: Three's `setProgram` skips
 * `WebGLUniforms.upload` when consecutive draws share `material.id` on a
 * built-in material, so resetting the bound program via
 * `renderer.state.useProgram(null)` before `renderBufferDirect` forces
 * `refreshMaterial = true` and a clean per-draw uniform and texture-unit
 * upload without recompiling programs or allocating per-region materials.
 * `ShaderMaterial` sets `uniformsNeedUpdate = true` instead. Uniform holders
 * live in a WeakMap rather than `material.userData` so `Material.clone()` and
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
  const previous: THREE.Material["onBeforeRender"] = material.onBeforeRender;
  const stock: boolean = previous === THREE.Material.prototype.onBeforeRender;
  const hook: THREE.Material["onBeforeRender"] = function (
    this: THREE.Material,
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
    geometry: THREE.BufferGeometry,
    object: THREE.Object3D,
    group: THREE.Group,
  ): void {
    if (!stock)
      previous.call(this, renderer, scene, camera, geometry, object, group);
    const influences: readonly number[] | undefined = isMesh(object)
      ? object.morphTargetInfluences
      : undefined;
    assertSparseMorphFits(renderer, geometry);
    syncSparseMorphUniforms(uniforms, geometry, influences);
    if (isShaderMaterial(this)) {
      this.uniformsNeedUpdate = true;
    } else {
      // Built-in materials skip WebGLUniforms.upload when consecutive draws
      // share material.id; clearing the cached program forces refreshMaterial
      // inside setProgram on the immediately following renderBufferDirect.
      renderer.state?.useProgram?.(null as unknown as WebGLProgram);
    }
  };
  if (stock) SPARSE_MORPH_MATERIAL_HOOKS.add(hook);
  material.onBeforeRender = hook;
}
