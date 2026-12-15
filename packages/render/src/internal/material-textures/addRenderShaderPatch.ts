import * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/IAutoMovieRenderMaterialShaderPatch";
import { MATERIAL_SHADER_PATCHES } from "./MATERIAL_SHADER_PATCHES";
import { applyRenderShaderPatches } from "./applyRenderShaderPatches";
import { readMaterialShaderPatches } from "./readMaterialShaderPatches";
import { shaderPatchKey } from "./shaderPatchKey";
import { SHADER_BINDINGS } from "./SHADER_BINDINGS";
import type { IShaderBinding } from "./IShaderBinding";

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
  // Three skips onBeforeCompile when a cached sequence returns. Rebind
  // the live uniforms even when the changed patch has identical source.
  for (const binding of SHADER_BINDINGS.get(material) ?? []) {
    const uniforms = binding.uniforms.deref();
    if (binding.key === key && uniforms !== undefined)
      applyRenderShaderPatches(patches, {
        vertexShader: binding.vertexShader,
        fragmentShader: binding.fragmentShader,
        uniforms,
      });
  }
  MATERIAL_SHADER_PATCHES.set(material, patches);
  material.onBeforeCompile = function (
    this: THREE.Material,
    shader: THREE.WebGLProgramParametersWithUniforms,
  ): void {
    const binding: IShaderBinding = {
      key,
      vertexShader: shader.vertexShader,
      fragmentShader: shader.fragmentShader,
      uniforms: new WeakRef(shader.uniforms),
    };
    applyRenderShaderPatches(patches, shader);
    const current: IShaderBinding[] = SHADER_BINDINGS.get(this) ?? [];
    SHADER_BINDINGS.set(this, [
      ...current.filter((entry: IShaderBinding): boolean => entry.uniforms.deref() !== undefined),
      binding,
    ]);
  };
  material.customProgramCacheKey = (): string => key;
  material.needsUpdate = true;
}
