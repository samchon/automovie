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
  ordinals?: Map<THREE.Object3D, number>,
): string {
  let frontier: ReadonlyMap<string, readonly THREE.Object3D[]> | undefined =
    frontiers?.get(anchor);
  if (frontier === undefined) {
    frontier = frontierOf(anchor, ordinals);
    frontiers?.set(anchor, frontier);
  }
  const same = frontier.get(node.name);
  if (!same || same.length <= 1) return node.name;
  const index = ordinals?.get(node);
  return `${node.name}#${index !== undefined && same[index] === node ? index : same.indexOf(node)}`;
}
