import type * as THREE from "three";

import { frontierOf } from "./frontierOf";

/**
 * A named node's segment under its nearest named ancestor: its name, with `#k`
 * when another named node of that ancestor's frontier shares the name.
 */
export function segmentOf(
  anchor: THREE.Object3D,
  node: THREE.Object3D,
  frontiers:
    | Map<THREE.Object3D, ReadonlyMap<string, readonly THREE.Object3D[]>>
    | undefined,
): string {
  let frontier: ReadonlyMap<string, readonly THREE.Object3D[]> | undefined =
    frontiers?.get(anchor);
  if (frontier === undefined) {
    frontier = frontierOf(anchor);
    frontiers?.set(anchor, frontier);
  }
  const same: readonly THREE.Object3D[] = frontier.get(node.name) ?? [node];
  return same.length <= 1 ? node.name : `${node.name}#${same.indexOf(node)}`;
}
