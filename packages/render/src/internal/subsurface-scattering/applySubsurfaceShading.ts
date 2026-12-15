import * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import { addReadableVertexPatch } from "../material-textures/addReadableVertexPatch";
import type { IApplySubsurfaceShadingImplementationRadius } from "./IApplySubsurfaceShadingImplementationRadius";
import { getSubsurfaceTexture } from "./getSubsurfaceTexture";
import { subsurfaceFragment } from "./subsurfaceFragment";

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
  const radiusUniform: THREE.IUniform<THREE.Vector3> = {
    value: new THREE.Vector3(radius.r, radius.g, radius.b),
  };
  const tableUniform: THREE.IUniform<THREE.DataTexture> = {
    value: getSubsurfaceTexture(),
  };
  material.userData.autoMovieSubsurfaceTexture = tableUniform.value;
  material.userData.subsurfaceRadius = { ...radius };
  addReadableVertexPatch(material, {
    key: "automovie-subsurface",
    apply: (shader: IAutoMovieRenderMaterialShaderSource): void => {
      shader.uniforms.subsurfaceRadius = radiusUniform;
      shader.uniforms.subsurfaceTable = tableUniform;
      shader.fragmentShader = subsurfaceFragment(shader.fragmentShader);
    },
  });
}
