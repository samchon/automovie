import type { IApplyMaterialShaderPatchesPatch } from "./IApplyMaterialShaderPatchesPatch";

/** Apply shader patch operations in registration order. */
export function applyRenderShaderPatches<Shader>(
  patches: readonly IApplyMaterialShaderPatchesPatch<Shader>[],
  shader: Shader,
): void {
  for (const patch of patches) patch.apply(shader);
}
