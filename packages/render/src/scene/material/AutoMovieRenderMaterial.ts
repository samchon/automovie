import type {
  IAutoMovieMaterial,
  IAutoMovieFilmView,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IApplyMaterialShaderPatchesPatch } from "../../internal/material-textures/IApplyMaterialShaderPatchesPatch";
import { addRenderShaderPatch } from "../../internal/material-textures/addRenderShaderPatch";
import { applyPracticalSurfaceMaterials as applyPracticalSurfaceMaterialsImplementation } from "../../internal/material-textures/applyPracticalSurfaceMaterials";
import { applyRenderShaderPatches } from "../../internal/material-textures/applyRenderShaderPatches";
import { buildRenderMaterial } from "../../internal/material-textures/buildRenderMaterial";
import { createDefaultRenderMaterial } from "../../internal/material-textures/createDefaultRenderMaterial";
import type { IAutoMovieRenderModelObject } from "../mesh/IAutoMovieRenderModelObject";
import type { AutoMovieRenderTextureResolver } from "./AutoMovieRenderTextureResolver";
import type { IAutoMovieRenderMaterialShaderPatch } from "./IAutoMovieRenderMaterialShaderPatch";

/** Public operations for Auto Movie Render Material. */
export namespace AutoMovieRenderMaterial {
  /** One patch operation applied to the same caller-owned shader value. */
  export interface IShaderPatchApplication<Shader> {
    /** Update the shader in place after any earlier patches have run. */
    apply: (shader: Shader) => void;
  }

  /** Build one owned Three physical material for a canonical material record. */
  export function build(
    material: IAutoMovieMaterial,
    resolveTexture?: AutoMovieRenderTextureResolver,
  ): THREE.MeshPhysicalMaterial {
    return buildRenderMaterial(material, resolveTexture);
  }

  /**
   * Append a patch, moving any matching key to the end. Replacing a patch
   * rebinds its uniforms. Change its revision whenever the generated shader
   * changes. For animation, update the existing uniform cells in place.
   */
  export function addShaderPatch(
    material: THREE.Material,
    patch: IAutoMovieRenderMaterialShaderPatch,
  ): void {
    addRenderShaderPatch(material, patch);
  }

  /** Apply shader patch operations in registration order. */
  export function applyShaderPatches<Shader>(
    patches: readonly IApplyMaterialShaderPatchesPatch<Shader>[],
    shader: Shader,
  ): void {
    applyRenderShaderPatches(patches, shader);
  }

  /**
   * Apply an admitted shot's practical surface cues to built prop instances.
   *
   * Use the surfaces selected by the film reader. Resolve scene node ids to the distinct model objects
   * mounted for those placements, for example by keeping the results supplied
   * to buildScene. Resolve each model-scoped material id to a prepared,
   * geometry- compatible material for that node and part. The host can use
   * AutoMovieRenderMaterial.build with its existing texture resolver and
   * retains ownership of those materials and textures. An initial key can
   * select the part's original material by supplying that same reference.
   *
   * This updates only tracked parts. When reusing a mounted scene across shots,
   * restore its staged materials or author opening tracks for parts whose prior
   * shot changed their material.
   *
   * @throws {Error} A target has no distinct single-material mesh, or its
   *   selected variant is unavailable.
   */
  export function applyPracticalSurfaceMaterials(
    view: Pick<IAutoMovieFilmView, "practicalSurfaces">,
    resolveNode: (node: string) => IAutoMovieRenderModelObject | undefined,
    resolveMaterial: (
      node: string,
      part: string,
      material: string,
    ) => THREE.Material | undefined,
  ): void {
    applyPracticalSurfaceMaterialsImplementation(
      view,
      resolveNode,
      resolveMaterial,
    );
  }

  /**
   * Neutral linear-gray rough dielectric used for a part without a material.
   * Caller owns this new material; no decoded texture or shader table is
   * acquired.
   */
  export function createDefault(): THREE.MeshStandardMaterial {
    return createDefaultRenderMaterial();
  }
}
