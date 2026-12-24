import type * as THREE from "three";

/**
 * Write every number that places a skin's drawn vertices, except its own world
 * matrix, into `key`: its joints, morph weights and rest positions.
 *
 * A skin has no version to compare, since its joints are moved as plain objects.
 *
 * @param mesh The skin.
 * @param key The numbers of the last placement, replaced.
 * @returns Whether one of them changed.
 */
export function renewSkinPlacement(mesh: THREE.SkinnedMesh, key: number[]): boolean {
  let changed: boolean = false;
  let length: number = 0;
  function put(value: number): void {
    if (key[length] !== value) {
      key[length] = value;
      changed = true;
    }
    ++length;
  }
  const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute | undefined =
    mesh.geometry.getAttribute("position");
  if (position !== undefined)
    put("version" in position ? position.version : position.data.version);
  for (const bone of mesh.skeleton.bones)
    for (const element of bone.matrixWorld.elements) put(element);
  for (const weight of mesh.morphTargetInfluences ?? []) put(weight);
  if (key.length !== length) {
    key.length = length;
    changed = true;
  }
  return changed;
}
