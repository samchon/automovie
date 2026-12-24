import * as THREE from "three";

import { isShaderMaterial } from "../three-kinds/isShaderMaterial";
import { DRAW_BINDINGS } from "./DRAW_BINDINGS";
import type { DrawBinding } from "./DrawBinding";

/**
 * Write a draw's values into its material and make three.js upload them.
 *
 * three.js skips the upload when two draws after each other share a material.
 * A `ShaderMaterial` has a flag for this. For a built-in material the bound
 * program is cleared, which makes `setProgram` refresh the material without a
 * new program or a material for each mesh.
 *
 * @param source Whose bindings to run when the drawn material has none of its
 *   own, as a clone that took over the hook alone.
 */
export function runDrawBindings(
  renderer: THREE.WebGLRenderer,
  material: THREE.Material,
  geometry: THREE.BufferGeometry,
  object: THREE.Object3D & { morphTargetInfluences?: readonly number[] },
  source: THREE.Material = material,
): void {
  const bindings: readonly DrawBinding[] | undefined =
    DRAW_BINDINGS.get(material) ?? DRAW_BINDINGS.get(source);
  if (bindings === undefined) return;
  for (const bind of bindings)
    bind(renderer, geometry, object.morphTargetInfluences);
  if (isShaderMaterial(material)) material.uniformsNeedUpdate = true;
  else renderer.state?.useProgram?.(null as unknown as WebGLProgram);
}
