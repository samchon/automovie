import * as THREE from "three";

import type { IPopulationChunk } from "./IPopulationChunk";

/**
 * Give a mesh whose instances changed a sphere that encloses all of them, without reading
 * one.
 *
 * The renderer orders opaque draws by the centre and the raycaster skips a ray that misses the
 * sphere. For a mesh without one, both ask three to walk over every instance. The places of the
 * members lie within `spread` of the centre of the chunk, and no vertex lies further from its
 * place than the reach of the geometry at the greatest scale.
 *
 * @param spread Greatest distance of a member from the centre of the chunk, metres.
 */
export function boundPopulationMesh(
  mesh: THREE.InstancedMesh,
  { center, memberScale }: Pick<IPopulationChunk, "center" | "memberScale">,
  spread: number,
  mirrored: boolean,
): void {
  if (mesh.boundingSphere !== null) return;
  // It is the geometry's sphere now, since a wind widens it.
  const shape: THREE.Sphere = mesh.geometry.boundingSphere!;
  mesh.boundingSphere = new THREE.Sphere(
    // A mirrored mesh holds its members in its own mirrored axes.
    new THREE.Vector3(mirrored ? -center.x : center.x, center.y, center.z),
    spread + (shape.center.length() + shape.radius) * memberScale,
  );
}
