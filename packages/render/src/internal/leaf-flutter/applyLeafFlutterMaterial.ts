import type * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/material/IAutoMovieRenderMaterialShaderPatch";
import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import { addRenderShaderPatch } from "../material-textures/addRenderShaderPatch";
import type { ILeafFlutter } from "./ILeafFlutter";
import { LEAF_FLUTTER_NORMAL } from "./LEAF_FLUTTER_NORMAL";
import { LEAF_FLUTTER_PARS } from "./LEAF_FLUTTER_PARS";
import { LEAF_FLUTTER_PATCH_KEY } from "./LEAF_FLUTTER_PATCH_KEY";
import { LEAF_FLUTTER_POSITION } from "./LEAF_FLUTTER_POSITION";

/**
 * Teach one material to turn each leaf about its stem, as
 * `applyFormationCycleMaterial` teaches one to march: the lit material, its
 * shadow projections and every pass override share the cells, so a leaf and its
 * shadow agree at every frame.
 *
 * The patch is kept out of the CPU-readable vertex patches: no reader turns the
 * leaves, so inspection reports the mesh within its grown bounds rather than
 * read its rest mesh as the drawn one. Applying it again replaces it.
 */
export function applyLeafFlutterMaterial(
  material: THREE.Material,
  flutter: ILeafFlutter,
): void {
  const patch: IAutoMovieRenderMaterialShaderPatch = {
    key: LEAF_FLUTTER_PATCH_KEY,
    apply: (shader: IAutoMovieRenderMaterialShaderSource): void => {
      Object.assign(shader.uniforms, flutter.uniforms);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", `#include <common>\n${LEAF_FLUTTER_PARS}`)
        .replace(
          "#include <beginnormal_vertex>",
          `#include <beginnormal_vertex>\n${LEAF_FLUTTER_NORMAL}`,
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>\n${LEAF_FLUTTER_POSITION}`,
        );
    },
  };
  addRenderShaderPatch(material, patch);
}
