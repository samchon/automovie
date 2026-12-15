import * as THREE from "three";

import type { IAutoMovieRenderFormationCycle } from "../../scene/formation/IAutoMovieRenderFormationCycle";
import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/material/IAutoMovieRenderMaterialShaderPatch";
import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import { addRenderShaderPatch } from "../material-textures/addRenderShaderPatch";
import { CYCLE_NORMAL } from "./CYCLE_NORMAL";
import { CYCLE_PARS } from "./CYCLE_PARS";
import { CYCLE_POSITION } from "./CYCLE_POSITION";
import { FORMATION_CYCLE_PATCH_KEY } from "./FORMATION_CYCLE_PATCH_KEY";
import { FORMATION_CYCLE_PATCHES } from "./FORMATION_CYCLE_PATCHES";

/**
 * Teach one material to place its vertices at each member's own cycle
 * position.
 *
 * Injection rather than a bespoke material, because a formation is drawn by
 * more than one material over a shot's life: the lit beauty material, and the
 * shadow depth/distance materials and depth, normal, mask and outline
 * overrides a guide pass swaps in. A pass that kept the rest pose while
 * beauty marched would make a review frame describe a film that does not
 * exist, so every one of them goes through here.
 *
 * The transform is applied in model space, before three's own instancing step
 * consumes `transformed`, so the member is posed and then placed rather than
 * the other way round. Normals are rotated by the same matrix, which keeps
 * the shading and the silhouette shells honest about the moving surface.
 *
 * The bake stores affine part transforms in three Float32 texture rows.
 * Shader interpolation blends adjacent matrices, so rotations are
 * approximated and can lose orthogonality between samples. The injection is
 * the material's shader patch `automovie-formation-cycle`, composed with its
 * other patches; applying it again, with this cycle or another, replaces it
 * rather than injecting twice.
 */
export function applyFormationCycleMaterial(
  material: THREE.Material,
  cycle: IAutoMovieRenderFormationCycle,
): void {
  const patch: IAutoMovieRenderMaterialShaderPatch = {
    key: FORMATION_CYCLE_PATCH_KEY,
    apply: (shader: IAutoMovieRenderMaterialShaderSource): void => {
      Object.assign(shader.uniforms, cycle.uniforms);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", `#include <common>\n${CYCLE_PARS}`)
        .replace(
          "#include <beginnormal_vertex>",
          `#include <beginnormal_vertex>\n${CYCLE_NORMAL}`,
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>\n${CYCLE_POSITION}`,
        );
    },
  };
  FORMATION_CYCLE_PATCHES.add(patch);
  addRenderShaderPatch(material, patch);
}
