import type * as THREE from "three";

import type { ITopologyInput } from "../collision-inspection/ITopologyInput";
import { readTopologyInput } from "../collision-inspection/readTopologyInput";
import type { IRigidPartRange } from "./IRigidPartRange";
import type { IRigidPartRanges } from "./IRigidPartRanges";

/**
 * Invert the built part table by object identity, never by display name.
 * Each merged group corresponds to one source mesh in traversal order.
 * Refuse incomplete or aliased tables without invalidating a drawable model.
 */
export function readRigidPartRanges(
  parts: readonly THREE.Mesh[],
  geometry: THREE.BufferGeometry,
  bindings: ReadonlyMap<string, THREE.Object3D>,
): IRigidPartRanges | undefined {
  if (geometry.groups.length !== parts.length) return undefined;
  const ids: Map<THREE.Object3D, string> = new Map();
  for (const [id, object] of bindings)
    ids.set(object, ids.has(object) ? "" : id);
  const ranges: IRigidPartRange[] = [];
  for (const [index, mesh] of parts.entries()) {
    const id: string | undefined = ids.get(mesh);
    if (id === undefined || id.trim().length === 0) return undefined;
    const { start, count } = geometry.groups[index]!;
    ranges.push({ id, start, end: start + count });
  }
  const input: ITopologyInput | null = readTopologyInput(geometry);
  return input === null ? undefined : { input, ranges };
}
