import type * as THREE from "three";

import type { IShaderBinding } from "./IShaderBinding";
import { SHADER_BINDINGS } from "./SHADER_BINDINGS";
import { bindShaderUniforms } from "./bindShaderUniforms";
import { readMaterialShaderPatches } from "./readMaterialShaderPatches";

/** WebGLRenderer.getProgram replaces the material's uniform table on each cache miss. */
export function compileRenderShaderPatches(
  this: THREE.Material,
  shader: THREE.WebGLProgramParametersWithUniforms,
  renderer: THREE.WebGLRenderer,
): void {
  const binding: IShaderBinding = {
    renderer: new WeakRef(renderer),
    vertexShader: shader.vertexShader,
    fragmentShader: shader.fragmentShader,
    uniforms: new WeakRef(shader.uniforms),
    added: bindShaderUniforms(shader, readMaterialShaderPatches(this)),
  };
  const current: IShaderBinding[] = SHADER_BINDINGS.get(this) ?? [];
  SHADER_BINDINGS.set(this, [
    ...current.filter((entry: IShaderBinding): boolean => {
      const host: THREE.WebGLRenderer | undefined = entry.renderer.deref();
      return host !== undefined && host !== renderer && entry.uniforms.deref() !== undefined;
    }),
    binding,
  ]);
}
