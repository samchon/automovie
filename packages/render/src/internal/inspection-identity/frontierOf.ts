import type * as THREE from "three";

/**
 * The named nodes whose nearest named ancestor is `anchor`, grouped by name in
 * depth-first child order.
 */
export function frontierOf(
  anchor: THREE.Object3D,
  ordinals?: Map<THREE.Object3D, number>,
): ReadonlyMap<string, readonly THREE.Object3D[]> {
  const groups: Map<string, THREE.Object3D[]> = new Map();
  function visit(parent: THREE.Object3D): void {
    for (const child of parent.children)
      if (child.name === "") visit(child);
      else {
        const group: THREE.Object3D[] | undefined = groups.get(child.name);
        if (group === undefined) groups.set(child.name, [child]);
        else {
          // Number twins in tree order, including hidden ones. A collision
          // walk can encounter them in reverse or skip whole subtrees.
          if (ordinals) {
            if (group.length === 1) ordinals.set(group[0]!, 0);
            ordinals.set(child, group.length);
          }
          group.push(child);
        }
      }
  }
  visit(anchor);
  return groups;
}
