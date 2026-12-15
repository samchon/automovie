import type * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import { addRenderShaderPatch } from "../material-textures/addRenderShaderPatch";
import type { IInstancedTrackUniforms } from "./IInstancedTrackUniforms";
import { INSTANCED_TRACK_NORMAL } from "./INSTANCED_TRACK_NORMAL";
import { INSTANCED_TRACK_PARS } from "./INSTANCED_TRACK_PARS";
import { INSTANCED_TRACK_PATCH_KEY } from "./INSTANCED_TRACK_PATCH_KEY";
import { INSTANCED_TRACK_POSITION } from "./INSTANCED_TRACK_POSITION";

/**
 * Patch a material to sample per-actor prepared rigid-part tracks on the GPU
 * via `texelFetch` with linear translation and shortest-arc nlerp rotation.
 */
export function applyInstancedTrackMaterial(
  material: THREE.Material,
  uniforms: IInstancedTrackUniforms,
): void {
  addRenderShaderPatch(material, {
    key: INSTANCED_TRACK_PATCH_KEY,
    apply: (shader: IAutoMovieRenderMaterialShaderSource): void => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", `#include <common>\n${INSTANCED_TRACK_PARS}`)
        .replace(
          "#include <beginnormal_vertex>",
          `#include <beginnormal_vertex>\n${INSTANCED_TRACK_NORMAL}`,
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>\n${INSTANCED_TRACK_POSITION}`,
        );
    },
  });
  material.needsUpdate = true;
}
