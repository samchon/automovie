import * as THREE from "three";
import { readCollisionAssemblyGroups } from "./readCollisionAssemblyGroups";

/**
 * Read a rigid assembly whose parts all moved together since it was built, or
 * none moved.
 *
 * @param root A visible object, after the frame's world-matrix update.
 * @returns The assembly's parts, or undefined when none was built, a part is
 *   missing or two parts moved relative to each other (`assemblyGroups`).
 */
export function readCollisionAssembly(
  root: THREE.Object3D,
): ReadonlySet<THREE.Object3D> | undefined {
  const groups: readonly ReadonlySet<THREE.Object3D>[] | undefined =
    readCollisionAssemblyGroups(root);
  return groups?.length === 1 ? groups[0] : undefined;
}
