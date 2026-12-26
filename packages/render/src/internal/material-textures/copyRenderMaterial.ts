import type * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/material/IAutoMovieRenderMaterialShaderPatch";
import { CARTOON_ILLUSTRATIONS } from "../cartoon-drawing/CARTOON_ILLUSTRATIONS";
import type { ICartoonIllustration } from "../cartoon-drawing/ICartoonIllustration";
import { DRAW_BINDINGS } from "../skeletal-pose/DRAW_BINDINGS";
import type { DrawBinding } from "../skeletal-pose/DrawBinding";
import type { ISparseMorphUniforms } from "../skeletal-pose/ISparseMorphUniforms";
import { SPARSE_MORPH_UNIFORMS } from "../skeletal-pose/SPARSE_MORPH_UNIFORMS";
import { readSparseMorphUniforms } from "../skeletal-pose/readSparseMorphUniforms";
import { MATERIAL_SHADER_PATCHES } from "./MATERIAL_SHADER_PATCHES";
import { readMaterialShaderPatches } from "./readMaterialShaderPatches";

/**
 * Copy a drawn material with its shader patches and draw bindings, which the clone of
 * three.js leaves out. Both share their textures and the uniforms of the patches, and
 * the program that they compile to.
 */
export function copyRenderMaterial<Material extends THREE.Material>(
  material: Material,
): Material {
  const copy: Material = material.clone();
  const illustration: ICartoonIllustration | undefined =
    CARTOON_ILLUSTRATIONS.get(material);
  if (illustration !== undefined) CARTOON_ILLUSTRATIONS.set(copy, illustration);
  copy.onBeforeCompile = material.onBeforeCompile;
  copy.customProgramCacheKey = material.customProgramCacheKey;
  const patches: readonly IAutoMovieRenderMaterialShaderPatch[] =
    readMaterialShaderPatches(material);
  if (patches.length !== 0) MATERIAL_SHADER_PATCHES.set(copy, [...patches]);
  const bindings: readonly DrawBinding[] | undefined =
    DRAW_BINDINGS.get(material);
  if (bindings !== undefined) {
    copy.onBeforeRender = material.onBeforeRender;
    DRAW_BINDINGS.set(copy, bindings);
  }
  const sparse: ISparseMorphUniforms | undefined =
    readSparseMorphUniforms(material);
  if (sparse !== undefined) SPARSE_MORPH_UNIFORMS.set(copy, sparse);
  return copy;
}
