import * as THREE from "three";

import { AutoMovieRenderDetailNormalTarget } from "./AutoMovieRenderDetailNormalTarget";
import { AutoMovieRenderMaterial } from "./AutoMovieRenderMaterial";
import type { IAutoMovieRenderMaterialShaderSource } from "./IAutoMovieRenderMaterialShaderSource";
import { createDetailNormalShaderPatch } from "./detailNormalShading/internal/createDetailNormalShaderPatch";

/** Public operations for Auto Movie Render Detail Normal Shading. */
export namespace AutoMovieRenderDetailNormalShading {
  /**
   * Blend a second tangent-space normal map over a material's normal map: the
   * detail map is sampled over the first UV set through its own texture
   * transform, its slopes scaled by `scale`, and the two combined by whiteout
   * blending, `normalize(vec3(n1.xy + n2.xy, n1.z * n2.z))`, so a fine relief
   * tiled over a coarser one keeps both. The material must already carry a
   * tangent-space `normalMap`.
   */
  export function apply(
    material: THREE.MeshPhysicalMaterial,
    texture: THREE.Texture,
    scale: number,
  ): void {
    const patch: IApplyDetailNormalPatch =
      AutoMovieRenderDetailNormalShading.createShaderPatch(texture, scale);
    material.userData.detailNormal = { texture, scale };
    AutoMovieRenderMaterial.addShaderPatch(material, patch);
  }

  /** One captured detail-normal compile operation. */
  export type IShaderPatch = {
    /** Stable program-cache contribution for this operation. */
    key: string;
    /** Edits source and uniforms using the captured texture transform and scale. */
    apply: (
      /** The source and uniform cells this patch mutates in place. */
      shader: Pick<
        IAutoMovieRenderMaterialShaderSource,
        "vertexShader" | "fragmentShader" | "uniforms"
      >,
    ) => void;
  };

  /** Capture one texture transform and scale for registration on a material. */
  export function createShaderPatch(
    texture: THREE.Texture,
    scale: number,
  ): IShaderPatch {
    return createDetailNormalShaderPatch(texture, scale);
  }

  /**
   * Insert code into the tangent-space branch of three's normal-map chunk, just
   * before the frame turns `mapN` into the normal, expanding the chunk first
   * unless an earlier patch already did, so patches that bend the tangent-space
   * normal compose in the order they run.
   */
  export function spliceTangentNormal(
    fragmentShader: string,
    code: string,
  ): string {
    const expanded: string = fragmentShader.includes(
      "#include <normal_fragment_maps>",
    )
      ? fragmentShader.replace(
          "#include <normal_fragment_maps>",
          THREE.ShaderChunk.normal_fragment_maps,
        )
      : fragmentShader;
    if (!expanded.includes(AutoMovieRenderDetailNormalTarget))
      throw new Error(
        "The normal-map chunk no longer has the tangent-space line normal blends splice into.",
      );
    return expanded.replace(
      AutoMovieRenderDetailNormalTarget,
      `${code}\n\t${AutoMovieRenderDetailNormalTarget}`,
    );
  }
}

interface IApplyDetailNormalPatch {
  key: string;
  apply: (
    shader: Pick<
      IAutoMovieRenderMaterialShaderSource,
      "vertexShader" | "fragmentShader" | "uniforms"
    >,
  ) => void;
}
