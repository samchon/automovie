import * as THREE from "three";

import { DRAW_SHADOW_HOOKS } from "./DRAW_SHADOW_HOOKS";
import { runDrawBindings } from "./runDrawBindings";

/**
 * Run the draw bindings of a mesh's depth material before each shadow draw,
 * where three.js calls the mesh and not the material. One hook serves all
 * bindings.
 */
export function bindDrawShadowHook(mesh: THREE.Mesh): void {
  const previous: THREE.Object3D["onBeforeShadow"] = mesh.onBeforeShadow;
  if (DRAW_SHADOW_HOOKS.has(previous)) return;
  const stock: boolean = previous === THREE.Object3D.prototype.onBeforeShadow;
  const hook: THREE.Object3D["onBeforeShadow"] = (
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
    runDrawBindings(renderer, depthMaterial, geometry, mesh);
  };
  DRAW_SHADOW_HOOKS.add(hook);
  mesh.onBeforeShadow = hook;
}
