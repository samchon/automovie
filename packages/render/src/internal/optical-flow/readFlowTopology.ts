import type * as THREE from "three";

import { digestSurfaceTopology } from "../collision-inspection/digestSurfaceTopology";
import type { IFlowState } from "./IFlowState";

/**
 * Name what joins the vertices of a geometry, equal for two seconds whose
 * vertices are the same ones.
 *
 * An index is digested once for each version of it. Without an index the
 * triangles are the stored positions, so writing those ends the surface.
 */
export function readFlowTopology(
  topologies: IFlowState["topologies"],
  geometry: THREE.BufferGeometry,
): string {
  const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
    geometry.getAttribute("position");
  const index: THREE.BufferAttribute | null = geometry.index;
  if (index === null)
    return [
      geometry.id,
      position.count,
      "data" in position ? position.data.version : position.version,
    ].join(":");
  const known: IFlowState.ITopology | undefined = topologies.get(index);
  if (known?.version === index.version && known.vertices === position.count)
    return known.text;
  const text: string = digestSurfaceTopology(geometry);
  topologies.set(index, {
    version: index.version,
    vertices: position.count,
    text,
  });
  return text;
}
