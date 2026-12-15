import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/IAutoMovieRenderMaterialShaderPatch";
import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/IAutoMovieRenderMaterialShaderSource";
import { applyRenderShaderPatches } from "./applyRenderShaderPatches";

/** Track only names introduced by patches. Three adds its own cells after compilation. */
export function bindShaderUniforms(
  shader: IAutoMovieRenderMaterialShaderSource,
  patches: readonly IAutoMovieRenderMaterialShaderPatch[],
): string[] {
  const existing: Set<string> = new Set(Object.keys(shader.uniforms));
  applyRenderShaderPatches(patches, shader);
  return Object.keys(shader.uniforms).filter((name: string): boolean => !existing.has(name));
}
