import type * as THREE from "three";

import type { IApplySubsurfaceShadingImplementationRadius } from "../../internal/subsurface-scattering/IApplySubsurfaceShadingImplementationRadius";
import { applySubsurfaceShading } from "../../internal/subsurface-scattering/applySubsurfaceShading";

/** Public operations for Auto Movie Render Subsurface Shading. */
export namespace AutoMovieRenderSubsurfaceShading {
  /**
   * Register the existing direct-diffuse subsurface shader approximation on a
   * new physical material, borrowing one shared lookup texture. Radius channels
   * are admitted nonnegative distances in metres by Engine validation; this
   * helper does not independently validate them or prove measured tissue
   * response.
   */
  export function apply(
    material: THREE.MeshPhysicalMaterial,
    radius: IApplySubsurfaceShadingImplementationRadius,
  ): void {
    applySubsurfaceShading(material, radius);
  }

  /**
   * Per-channel subsurface scattering distance, admitted nonnegative by Engine
   * validation.
   */
  export interface IScatteringRadius {
    /** Red channel's scattering distance, metres. */
    r: number;
    /** Green channel's scattering distance, metres. */
    g: number;
    /** Blue channel's scattering distance, metres. */
    b: number;
  }
}
