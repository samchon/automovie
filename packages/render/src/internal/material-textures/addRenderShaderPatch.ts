import type * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/IAutoMovieRenderMaterialShaderPatch";
import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/IAutoMovieRenderMaterialShaderSource";
import { MATERIAL_SHADER_PATCHES } from "./MATERIAL_SHADER_PATCHES";
import { SHADER_BINDINGS } from "./SHADER_BINDINGS";
import { bindShaderUniforms } from "./bindShaderUniforms";
import { compileRenderShaderPatches } from "./compileRenderShaderPatches";
import { readMaterialShaderPatches } from "./readMaterialShaderPatches";
import { shaderPatchKey } from "./shaderPatchKey";

/** Register a material shader patch in stable key order. */
export function addRenderShaderPatch(
  material: THREE.Material,
  patch: IAutoMovieRenderMaterialShaderPatch,
): void {
  const patches: IAutoMovieRenderMaterialShaderPatch[] = [
    ...readMaterialShaderPatches(material).filter(
      (one: IAutoMovieRenderMaterialShaderPatch): boolean =>
        one.key !== patch.key,
    ),
    patch,
  ];
  const key: string = patches.map(shaderPatchKey).join("+");
  // On A -> B -> cached A, WebGLRenderer.getProgram keeps B's table.
  // Replace the patch cells on each renderer's latest table.
  for (const binding of SHADER_BINDINGS.get(material) ?? []) {
    const uniforms: IAutoMovieRenderMaterialShaderSource["uniforms"] | undefined =
      binding.uniforms.deref();
    if (uniforms === undefined || binding.renderer.deref() === undefined) continue;
    for (const name of binding.added) delete uniforms[name];
    binding.added = bindShaderUniforms({
      vertexShader: binding.vertexShader,
      fragmentShader: binding.fragmentShader,
      uniforms,
    }, patches);
  }
  MATERIAL_SHADER_PATCHES.set(material, patches);
  material.onBeforeCompile = compileRenderShaderPatches;
  material.customProgramCacheKey = (): string => key;
  material.needsUpdate = true;
}
