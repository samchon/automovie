import { editShader } from "../shader-program/editShader";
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
  return editShader(vertexShader, [
    { place: "morphtarget_pars_vertex", after: SPARSE_MORPH_PARS_GLSL },
    { place: "morphtarget_vertex", after: SPARSE_MORPH_POSITION_GLSL },
    {
      place: "morphnormal_vertex",
      after: SPARSE_MORPH_NORMAL_GLSL,
      optional: true,
    },
  ]);
}
