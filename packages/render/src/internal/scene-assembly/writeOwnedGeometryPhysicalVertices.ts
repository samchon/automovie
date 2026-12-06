import type { IAutoMovieMesh } from "@automovie/interface";
import type * as THREE from "three";

import { assertOwnablePhysicalVertexMetadata } from "./assertOwnablePhysicalVertexMetadata";
import { copyGeometryPhysicalVertices } from "./copyGeometryPhysicalVertices";
import { validateGeometryPhysicalVertices } from "./validateGeometryPhysicalVertices";

/**
 * Replace the physical-vertex table on generated, viewer-owned geometry.
 *
 * Absence removes the prior table; an explicit all-null table remains. Imported
 * wire records refuse the write instead of changing caller state.
 */
export function writeOwnedGeometryPhysicalVertices(
  geometry: THREE.BufferGeometry,
  metadata: IAutoMovieMesh["physicalVertices"],
): void {
  assertOwnablePhysicalVertexMetadata(geometry);
  if (metadata === undefined)
    delete geometry.userData.automovieMeshPhysicalVertices;
  else {
    const result: NonNullable<IAutoMovieMesh["physicalVertices"]> =
      copyGeometryPhysicalVertices(metadata);
    validateGeometryPhysicalVertices(geometry, result);
    geometry.userData.automovieMeshPhysicalVertices = result;
  }
}
