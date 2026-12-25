import type {
  IAutoMovieFilmView,
  IAutoMovieMaterial,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IApplyMaterialShaderPatchesPatch } from "../../internal/material-textures/IApplyMaterialShaderPatchesPatch";
import { addRenderShaderPatch } from "../../internal/material-textures/addRenderShaderPatch";
import { applyPracticalSurfaceMaterials as applyPracticalSurfaceMaterialsImplementation } from "../../internal/material-textures/applyPracticalSurfaceMaterials";
import { applyRenderShaderPatches } from "../../internal/material-textures/applyRenderShaderPatches";
import { buildRenderMaterial } from "../../internal/material-textures/buildRenderMaterial";
import { createDefaultRenderMaterial } from "../../internal/material-textures/createDefaultRenderMaterial";
import type { SHADER_LINES } from "../../internal/shader-program/SHADER_LINES";
import { editShader as editShaderImplementation } from "../../internal/shader-program/editShader";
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

  /**
   * A place in a program of three.js where code can go.
   *
   * - `main`: the main function. Text before it declares, text after it opens the
   *   function's body.
   * - The name of a chunk of three.js, such as `begin_vertex`.
   * - One line within a chunk or program: `normalSlopes` scales the slopes of the
   *   normal map; `tangentNormal` turns them into the normal; `mapSample`
   *   multiplies the base colour by its image; `diffuseSum` adds direct and
   *   indirect diffuse light; `absorption` and `transmittance` compute what a
   *   volume lets through; `lineEnd`, `lineEnds` and `lineClip` declare, place
   *   and project the ends of a wide line.
   */
  export type ShaderPlace =
    | "main"
    | "morphinstance_vertex"
    | keyof typeof THREE.ShaderChunk
    | keyof typeof SHADER_LINES;

  /** Code to put at one place of a shader program. */
  export interface IShaderEdit {
    /** Where the code goes. */
    readonly place: ShaderPlace;

    /** Code that runs directly before the place, after any put there earlier. */
    readonly before?: string;

    /** Code that runs directly after the place, before any put there earlier. */
    readonly after?: string;

    /** Code that takes the place's own. Later edits still find a chunk. */
    readonly replace?: string;

    /** Whether a program without the place stays as it is; otherwise it throws. */
    readonly optional?: boolean;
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

  /**
   * Put code at named places of a program of three.js, for use in a patch's
   * `apply`. It throws when the installed three.js no longer has a place.
   */
  export function editShader(
    source: string,
    edits: readonly IShaderEdit[],
  ): string {
    return editShaderImplementation(source, edits);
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
   * A part is a mesh, or a group whose meshes below all change. A mesh with
   * several materials needs the cue's slot, and only that slot of a copied list
   * changes, so other meshes over the same list keep theirs.
   *
   * This updates only tracked parts. When reusing a mounted scene across shots,
   * call the returned function first, or author opening tracks for parts whose
   * prior shot changed their material.
   *
   * A cue is left out when its target has no mesh, has not the slot that it asks
   * for, or has several and the cue names none, when an earlier cue changed the
   * same material, and when its variant was not prepared. The part, or the model
   * without that part, names it as a fault, and every other cue is applied. A
   * cue for a node that is not in the scene changes nothing.
   *
   * @returns A function that puts the replaced materials back as staged.
   */
  export function applyPracticalSurfaceMaterials(
    view: Pick<IAutoMovieFilmView, "practicalSurfaces">,
    resolveNode: (node: string) => IAutoMovieRenderModelObject | undefined,
    resolveMaterial: (
      node: string,
      part: string,
      material: string,
    ) => THREE.Material | undefined,
  ): () => void {
    return applyPracticalSurfaceMaterialsImplementation(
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
