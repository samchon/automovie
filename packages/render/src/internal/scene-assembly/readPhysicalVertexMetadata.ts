import type { IAutoMovieMesh } from "@automovie/interface";
import type * as THREE from "three";

import { isUint16Array } from "../three-kinds/isUint16Array";

/** Admit either resident metadata or wire pairs without claiming their geometry. */
export function readPhysicalVertexMetadata(
  geometry: THREE.BufferGeometry,
): IAutoMovieMesh["physicalVertices"] {
  const raw: boolean =
    geometry.userData.automovieMeshPhysicalVertices !== undefined;
  const wire: boolean =
    geometry.userData.automoviePhysicalVertices !== undefined;
  const attribute: ReturnType<THREE.BufferGeometry["getAttribute"]> =
    geometry.getAttribute("_automovie_physical_source");
  if (!raw && !wire) {
    if (attribute !== undefined)
      throw new Error("Orphan physical source attribute.");
    return undefined;
  }
  if (raw && (wire || attribute !== undefined))
    throw new Error("Conflicting physical source namespaces.");
  let input: NonNullable<IAutoMovieMesh["physicalVertices"]> =
    geometry.userData.automovieMeshPhysicalVertices;
  if (wire) {
    const record: Pick<
      NonNullable<IAutoMovieMesh["physicalVertices"]>,
      "sources"
    > = geometry.userData.automoviePhysicalVertices;
    if (
      attribute === undefined ||
      attribute.itemSize !== 2 ||
      attribute.normalized ||
      !isUint16Array(attribute.array)
    )
      throw new Error("Malformed physical source wire namespace.");
    const vertices: (number | null)[] = [];
    for (let vertex: number = 0; vertex < attribute.count; ++vertex) {
      const reference: number =
        attribute.getX(vertex) + 65536 * attribute.getY(vertex);
      vertices.push(reference === 0 ? null : reference - 1);
    }
    input = { sources: record.sources, vertices };
  }
  return input;
}
