import type { IAutoMovieMaterialWear } from "@automovie/interface";
import type * as THREE from "three";

import type { IApplyMaterialWearResult } from "../../internal/surface-shaders/IApplyMaterialWearResult";
import { applyWearShading } from "../../internal/surface-shaders/applyWearShading";

/** Operations that prepare geometry and material for authored surface wear. */
export namespace AutoMovieRenderWearShading {
  /** Worn geometry and its edge-distance data texture; caller owns both. */
  export interface IAppliedMaterialWear {
    /** Non-indexed copy of the input geometry with attributes for edge wear. */
    geometry: THREE.BufferGeometry;
    /** Edge distances sampled by the wear shader. */
    texture: THREE.DataTexture;
  }

  /** Measure feature edges, prepare worn geometry and install its shader patch. */
  export function apply(
    geometry: THREE.BufferGeometry,
    material: THREE.MeshStandardMaterial,
    wear: IAutoMovieMaterialWear,
  ): IApplyMaterialWearResult {
    return applyWearShading(geometry, material, wear);
  }
}
