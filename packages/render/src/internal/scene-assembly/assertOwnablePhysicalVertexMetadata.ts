import type * as THREE from "three";

/** Imported wire metadata is borrowed by the viewer and cannot be overwritten. */
export function assertOwnablePhysicalVertexMetadata(
  geometry: THREE.BufferGeometry,
): void {
  if (
    geometry.userData.automoviePhysicalVertices !== undefined ||
    geometry.getAttribute("_automovie_physical_source") !== undefined
  )
    throw new Error("Imported physical source metadata is readonly.");
}
