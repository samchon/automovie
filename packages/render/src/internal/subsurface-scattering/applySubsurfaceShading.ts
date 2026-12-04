import * as THREE from "three";
import { AutoMovieRenderMaterial } from "../../scene/AutoMovieRenderMaterial";
import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/IAutoMovieRenderMaterialShaderSource";
import { getSubsurfaceTexture } from "./getSubsurfaceTexture";
import { subsurfaceFragment } from "./subsurfaceFragment";
import type { IApplySubsurfaceShadingImplementationRadius } from "./IApplySubsurfaceShadingImplementationRadius";

/**
 * Register the existing direct-diffuse subsurface shader approximation on a
 * new physical material, borrowing one shared lookup texture. Radius channels
 * are admitted nonnegative distances in metres by Engine validation; this
 * helper does not independently validate them or prove measured tissue
 * response.
 */
export function applySubsurfaceShading(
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

interface IApplySubsurfaceShadingImplementationRadiusUniform {
  value: THREE.Vector3;
}

interface IApplySubsurfaceShadingImplementationTableUniform {
  value: THREE.DataTexture;
}
