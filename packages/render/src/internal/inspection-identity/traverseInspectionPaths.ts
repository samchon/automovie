import type * as THREE from "three";

import { joinInspectionPath } from "./joinInspectionPath";

/**
 * Visit the root and everything beneath it, in the order of `traverse`, each
 * with its inspection path. A path is extended from the path of the parent, so
 * a deep scene is not walked up again for every object.
 */
export function traverseInspectionPaths(
  root: THREE.Object3D,
  visit: (object: THREE.Object3D, path: string) => void,
): void {
  function walk(object: THREE.Object3D, path: string): void {
    visit(object, path);
    for (const child of object.children)
      walk(
        child,
        child.name === "" ? path : joinInspectionPath(path, child.name),
      );
  }
  walk(root, "");
}
