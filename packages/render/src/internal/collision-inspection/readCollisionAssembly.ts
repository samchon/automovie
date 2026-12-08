import * as THREE from "three";

import { readCollisionAssemblyGroups } from "./readCollisionAssemblyGroups";

/**
 * Read the built assembly if all parts still move together.
 *
 * Use current world matrices. Missing or independently moved parts invalidate it.
 */
export function readCollisionAssembly(
  root: THREE.Object3D,
): ReadonlySet<THREE.Object3D> | undefined {
  const groups: readonly ReadonlySet<THREE.Object3D>[] | undefined =
    readCollisionAssemblyGroups(root);
  return groups?.length === 1 ? groups[0] : undefined;
}
