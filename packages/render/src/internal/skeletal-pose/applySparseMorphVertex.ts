import { SPARSE_MORPH_NORMAL_GLSL } from "./SPARSE_MORPH_NORMAL_GLSL";
import { SPARSE_MORPH_PARS_GLSL } from "./SPARSE_MORPH_PARS_GLSL";
import { SPARSE_MORPH_POSITION_GLSL } from "./SPARSE_MORPH_POSITION_GLSL";

/**
 * Inject AutoMovie's CSR sparse GPU morph evaluation after Three's morph
 * includes in a vertex shader.
 *
 * Keeping Three's `#include` markers in place preserves compatibility with any
 * stock `morphAttributes` geometry and keeps ordering assertions against
 * `#include <morphtarget_vertex>` valid. A shader lacking the morph parameter
 * or position chunk is refused rather than silently skipping sparse morphs.
 */
export function applySparseMorphVertex(vertexShader: string): string {
  for (const marker of [
    "#include <morphtarget_pars_vertex>",
    "#include <morphtarget_vertex>",
  ] as const)
    if (!vertexShader.includes(marker))
      throw new Error(
        `Sparse morph targets need the ${marker} chunk in the vertex shader.`,
      );
  let patched: string = vertexShader
    .replace(
      "#include <morphtarget_pars_vertex>",
      `#include <morphtarget_pars_vertex>\n${SPARSE_MORPH_PARS_GLSL}`,
    )
    .replace(
      "#include <morphtarget_vertex>",
      `#include <morphtarget_vertex>\n${SPARSE_MORPH_POSITION_GLSL}`,
    );
  if (patched.includes("#include <morphnormal_vertex>"))
    patched = patched.replace(
      "#include <morphnormal_vertex>",
      `#include <morphnormal_vertex>\n${SPARSE_MORPH_NORMAL_GLSL}`,
    );
  return patched;
}
