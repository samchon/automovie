import * as THREE from "three";

import { DRAW_BINDINGS } from "./DRAW_BINDINGS";
import { DRAW_BINDING_HOOKS } from "./DRAW_BINDING_HOOKS";
import type { DrawBinding } from "./DrawBinding";
import { runDrawBindings } from "./runDrawBindings";

/** Run a binding before each draw of a material, after its earlier ones. */
export function addDrawBinding(
  material: THREE.Material,
  binding: DrawBinding,
): void {
  const bindings: readonly DrawBinding[] | undefined = DRAW_BINDINGS.get(
    material,
  );
  DRAW_BINDINGS.set(material, [...(bindings ?? []), binding]);
  if (bindings !== undefined) return;
  const previous: THREE.Material["onBeforeRender"] = material.onBeforeRender;
  const stock: boolean = previous === THREE.Material.prototype.onBeforeRender;
  const hook: THREE.Material["onBeforeRender"] = function (
    this: THREE.Material,
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
    geometry: THREE.BufferGeometry,
    object: THREE.Object3D,
    group: THREE.Group,
  ): void {
    if (!stock)
      previous.call(this, renderer, scene, camera, geometry, object, group);
    runDrawBindings(renderer, this, geometry, object, material);
  };
  if (stock) DRAW_BINDING_HOOKS.add(hook);
  material.onBeforeRender = hook;
}
