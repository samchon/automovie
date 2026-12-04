import * as THREE from "three";

import { AutoMovieRenderMaterial } from "./AutoMovieRenderMaterial";
import type { IAutoMovieRenderMaterialShaderSource } from "./IAutoMovieRenderMaterialShaderSource";
import { getSubsurfaceTexture } from "../internal/subsurface-scattering/getSubsurfaceTexture";
import { subsurfaceFragment } from "../internal/subsurface-scattering/subsurfaceFragment";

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
    const radiusUniform: IApplySubsurfaceShadingImplementationRadiusUniform = {
      value: new THREE.Vector3(radius.r, radius.g, radius.b),
    };
    const tableUniform: IApplySubsurfaceShadingImplementationTableUniform = {
      value: getSubsurfaceTexture(),
    };
    material.userData.autoMovieSubsurfaceTexture = tableUniform.value;
    material.userData.subsurfaceRadius = { ...radius };
    AutoMovieRenderMaterial.addShaderPatch(material, {
      key: "automovie-subsurface",
      apply: (shader: IAutoMovieRenderMaterialShaderSource): void => {
        shader.uniforms.subsurfaceRadius = radiusUniform;
        shader.uniforms.subsurfaceTable = tableUniform;
        shader.fragmentShader = subsurfaceFragment(shader.fragmentShader);
      },
    });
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

interface IApplySubsurfaceShadingImplementationRadius {
  r: number;
  g: number;
  b: number;
}

interface IApplySubsurfaceShadingImplementationRadiusUniform {
  value: THREE.Vector3;
}

interface IApplySubsurfaceShadingImplementationTableUniform {
  value: THREE.DataTexture;
}
