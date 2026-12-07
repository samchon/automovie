import type * as THREE from "three";

/**
 * The named nodes whose nearest named ancestor is `anchor`, grouped by name in
 * depth-first child order.
 */
export function frontierOf(
  anchor: THREE.Object3D,
): ReadonlyMap<string, readonly THREE.Object3D[]> {
  const groups: Map<string, THREE.Object3D[]> = new Map();
  function visit(parent: THREE.Object3D): void {
    for (const child of parent.children)
      if (child.name === "") visit(child);
      else {
        const group: THREE.Object3D[] | undefined = groups.get(child.name);
        if (group === undefined) groups.set(child.name, [child]);
        else group.push(child);
      }
  }
  visit(anchor);
  return groups;
}
