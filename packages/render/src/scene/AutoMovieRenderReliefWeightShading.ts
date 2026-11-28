import type * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderSource } from "./IAutoMovieRenderMaterialShaderSource";
import { applyReliefWeights as applyReliefWeightsImplementation } from "./reliefWeightShading/internal/applyReliefWeights";
import { createReliefWeightShaderPatch as createReliefWeightShaderPatchImplementation } from "./reliefWeightShading/internal/createReliefWeightShaderPatch";

/** Public operations for Auto Movie Render Relief Weight Shading. */
export namespace AutoMovieRenderReliefWeightShading {
  /** One relief-weight shader operation registered on a material. */
  export type IShaderPatch = {
    /** Stable program-cache contribution for this operation. */
    key: string;
    /** Adds relief interpolation and normal modulation to this shader. */
    apply: (
      /** The source and uniform cells this patch mutates in place. */
      shader: Pick<
        IAutoMovieRenderMaterialShaderSource,
        "vertexShader" | "fragmentShader" | "uniforms"
      >,
    ) => void;
  };

  /**
   * Create the compile-hook operation that applies relief-weight shader
   * changes.
   */
  export function createShaderPatch(): IShaderPatch {
    return createReliefWeightShaderPatchImplementation();
  }

  /**
   * Scale a material's normal-map slopes by each vertex's relief weight (the
   * mesh's `reliefWeight` attribute, interpolated across the triangle), before
   * any detail map or overlay blends in, so a relief deepens or flattens across
   * the surface while the finer detail stays even. The material must carry a
   * tangent-space `normalMap`, and every mesh drawn with it must carry the
   * attribute.
   */
  export function apply(material: THREE.Material): void {
    applyReliefWeightsImplementation(material);
  }
}
