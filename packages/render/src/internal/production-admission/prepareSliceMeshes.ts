import * as THREE from "three";

import { inspectionPathOfImplementation } from "../inspection-identity/inspectionPathOfImplementation";
import { prepareInspectionPathMatcher } from "../inspection-identity/prepareInspectionPathMatcher";
import { isBatchedMesh } from "../three-kinds/isBatchedMesh";
import { isInstancedMesh } from "../three-kinds/isInstancedMesh";
import { isMesh } from "../three-kinds/isMesh";

/**
 * Select the single meshes of each path pattern, shown or hidden.
 *
 * A call compares the scene's objects and their parents with the preceding call
 * and matches paths again only when one of them has changed.
 */
export function prepareSliceMeshes(
  scene: THREE.Scene,
  patterns: ReadonlySet<string>,
): () => ReadonlyMap<string, readonly THREE.Mesh[]> {
  const objects: THREE.Object3D[] = [];
  const parents: (THREE.Object3D | null)[] = [];
  let selected: ReadonlyMap<string, readonly THREE.Mesh[]> | undefined;
  return () => {
    let count: number = 0;
    let changed: boolean = selected === undefined;
    scene.traverse((object: THREE.Object3D): void => {
      if (objects[count] !== object || parents[count] !== object.parent) {
        changed = true;
        objects[count] = object;
        parents[count] = object.parent;
      }
      ++count;
    });
    if (objects.length !== count) {
      changed = true;
      objects.length = count;
      parents.length = count;
    }
    if (selected !== undefined && !changed) return selected;
    const meshes: { path: string; mesh: THREE.Mesh }[] = objects.flatMap((object: THREE.Object3D) =>
      isMesh(object) && !isBatchedMesh(object) && !isInstancedMesh(object)
        ? [{ path: inspectionPathOfImplementation(scene, object), mesh: object }]
        : []);
    selected = new Map([...patterns].map((pattern: string): [string, THREE.Mesh[]] => {
      const matches: ReturnType<typeof prepareInspectionPathMatcher> = prepareInspectionPathMatcher(pattern);
      return [pattern, meshes.filter(({ path }) => matches(path)).map(({ mesh }) => mesh)];
    }));
    return selected;
  };
}
