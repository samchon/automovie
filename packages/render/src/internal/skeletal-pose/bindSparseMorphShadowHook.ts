import * as THREE from "three";

import { isShaderMaterial } from "../three-kinds/isShaderMaterial";
import type { ISparseMorphUniforms } from "./ISparseMorphUniforms";
import { readSparseMorphUniforms } from "./readSparseMorphUniforms";
import { syncSparseMorphUniforms } from "./syncSparseMorphUniforms";

/**
 * Sync a mesh's sparse morph uniforms before Three's `WebGLShadowMap` submits
 * `customDepthMaterial` or `customDistanceMaterial` (shadow passes invoke
 * `object.onBeforeShadow`, not `material.onBeforeRender`).
 */
export function bindSparseMorphShadowHook(mesh: THREE.Mesh): void {
  const previous: THREE.Object3D["onBeforeShadow"] = mesh.onBeforeShadow;
  const stock: boolean = previous === THREE.Object3D.prototype.onBeforeShadow;
  mesh.onBeforeShadow = (
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
    shadowCamera: THREE.Camera,
    geometry: THREE.BufferGeometry,
    depthMaterial: THREE.Material,
    group: THREE.Group,
  ): void => {
    if (!stock)
      previous.call(
        mesh,
        renderer,
        scene,
        camera,
        shadowCamera,
        geometry,
        depthMaterial,
        group,
      );
    const uniforms: ISparseMorphUniforms | undefined =
      readSparseMorphUniforms(depthMaterial);
    if (uniforms === undefined) return;
    syncSparseMorphUniforms(uniforms, geometry, mesh.morphTargetInfluences);
    if (isShaderMaterial(depthMaterial)) {
      depthMaterial.uniformsNeedUpdate = true;
    } else {
      renderer.state?.useProgram?.(null as unknown as WebGLProgram);
    }
  };
}
