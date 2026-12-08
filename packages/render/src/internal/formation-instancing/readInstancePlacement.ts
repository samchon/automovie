import type * as THREE from "three";

/**
 * Read the placement one instance stands at in its mesh's frame.
 *
 * Every inspection reader takes instance placements through this owner, so a
 * formation representation that composes its slot arrangement at draw time
 * changes this one reader rather than each consumer.
 *
 * @param mesh The instanced mesh.
 * @param index The instance's index.
 * @param target Matrix the placement is written into.
 * @returns `target`.
 */
export function readInstancePlacement(
  mesh: THREE.InstancedMesh,
  index: number,
  target: THREE.Matrix4,
): THREE.Matrix4 {
  mesh.getMatrixAt(index, target);
  return target;
}
