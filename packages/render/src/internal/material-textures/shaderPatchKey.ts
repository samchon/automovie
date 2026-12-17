import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/material/IAutoMovieRenderMaterialShaderPatch";

/**
 * Escape UTF-16 code units, including lone surrogates. Three joins parameters
 * with commas. Reserve + between patches and : before an optional revision.
 */
export function shaderPatchKey(
  patch: IAutoMovieRenderMaterialShaderPatch,
): string {
  function encode(value: string): string {
    if (value.length === 0) return "%";
    return value.replace(/[^A-Za-z0-9_.-]/g, (unit: string): string =>
      "%" + unit.charCodeAt(0).toString(16).padStart(4, "0"),
    );
  }
  return encode(patch.key) +
    (patch.revision === undefined ? "" : ":" + encode(patch.revision));
}
