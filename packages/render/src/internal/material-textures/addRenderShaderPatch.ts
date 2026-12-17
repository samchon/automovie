import type * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/material/IAutoMovieRenderMaterialShaderPatch";
import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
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
  // Stage every renderer before publishing any changes. A later patch can throw
  // even after an earlier renderer accepted the entire sequence.
  const publish: Array<() => void> = [];
  for (const binding of SHADER_BINDINGS.get(material) ?? []) {
    const uniforms: IAutoMovieRenderMaterialShaderSource["uniforms"] | undefined =
      binding.uniforms.deref();
    if (uniforms === undefined || binding.renderer.deref() === undefined)
      continue;
    const staged: IAutoMovieRenderMaterialShaderSource["uniforms"] = {
      ...uniforms,
    };
    for (const name of binding.added) delete staged[name];
    // Isolate writes to existing cells without cloning textures or other GPU resources.
    for (const [name, cell] of Object.entries(staged))
      staged[name] =
      { ...cell };
    const retained: IAutoMovieRenderMaterialShaderSource["uniforms"] = {
      ...staged,
    };
    const added: string[] = bindShaderUniforms(
      {
        vertexShader: binding.vertexShader,
        fragmentShader: binding.fragmentShader,
        uniforms: staged,
      },
      patches,
    );
    publish.push((): void => {
      for (const name of Object.keys(uniforms))
        if (!Object.hasOwn(staged, name)) delete uniforms[name];
      for (const [name, cell] of Object.entries(staged)) {
        if (cell !== retained[name]) uniforms[name] = cell;
        else if (!Object.is(uniforms[name]!.value, cell.value))
          uniforms[name]!.value = cell.value;
      }
      binding.added = added;
    });
  }
  for (const commit of publish) commit();
  MATERIAL_SHADER_PATCHES.set(material, patches);
  material.onBeforeCompile = compileRenderShaderPatches;
  material.customProgramCacheKey = (): string => key;
  material.needsUpdate = true;
}
