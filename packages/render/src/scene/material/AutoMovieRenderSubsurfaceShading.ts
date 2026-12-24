import type * as THREE from "three";

import type { IApplySubsurfaceShadingImplementationRadius } from "../../internal/subsurface-scattering/IApplySubsurfaceShadingImplementationRadius";
import { applySubsurfaceShading } from "../../internal/subsurface-scattering/applySubsurfaceShading";
import { drawWithSubsurface } from "../../internal/subsurface-scattering/drawWithSubsurface";

/** Public operations for Auto Movie Render Subsurface Shading. */
export namespace AutoMovieRenderSubsurfaceShading {
  /**
   * Let the diffuse light of a new physical material spread under its surface
   * by a deviation in metres for each colour. Every beauty draw of this package
   * spreads it; a host that calls `renderer.render` itself wraps it in `draw`.
   * The radii are not checked here.
   */
  export function apply(
    material: THREE.MeshPhysicalMaterial,
    radius: IApplySubsurfaceShadingImplementationRadius,
  ): void {
    applySubsurfaceShading(material, radius);
  }

  /**
   * Run a host's own beauty draw of a scene, into the renderer's current
   * target, with the light of its scattering surfaces spread.
   */
  export function draw(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
    render: () => void,
  ): void {
    drawWithSubsurface(renderer, scene, camera, render);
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
