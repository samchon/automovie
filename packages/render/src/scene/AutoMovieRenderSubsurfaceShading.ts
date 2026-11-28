import * as THREE from "three";

import { applySubsurfaceShadingImplementation } from "./subsurfaceShading/internal/applySubsurfaceShadingImplementation";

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
    radius: AutoMovieRenderSubsurfaceShading.IScatteringRadius,
  ): void {
    applySubsurfaceShadingImplementation(material, radius);
  }

  export interface IScatteringRadius {
    r: number;
    g: number;
    b: number;
  }
}
