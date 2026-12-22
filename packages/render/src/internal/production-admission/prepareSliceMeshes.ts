import * as THREE from "three";

import { inspectionPathOfImplementation } from "../inspection-identity/inspectionPathOfImplementation";
import { prepareInspectionPathMatcher } from "../inspection-identity/prepareInspectionPathMatcher";
import { isBatchedMesh } from "../three-kinds/isBatchedMesh";
import { isInstancedMesh } from "../three-kinds/isInstancedMesh";
import { isMesh } from "../three-kinds/isMesh";

/**
 * Select the single meshes of each path pattern, shown or hidden.
 *
 * The scene is traversed here once. Afterwards its objects report what joins or
 * leaves them, and paths are matched again only after such a change.
 */
export function prepareSliceMeshes(
  scene: THREE.Scene,
  patterns: ReadonlySet<string>,
): () => ReadonlyMap<string, readonly THREE.Mesh[]> {
  const matchers: [string, ReturnType<typeof prepareInspectionPathMatcher>][] =
    [...patterns].map((pattern) => [pattern, prepareInspectionPathMatcher(pattern)]);
  const meshes: Set<THREE.Mesh> = new Set();
  let selected: ReadonlyMap<string, readonly THREE.Mesh[]> | null = null;

  function join({ child }: { readonly child: THREE.Object3D }): void {
    selected = null;
    child.traverse((object: THREE.Object3D): void => {
      object.addEventListener("childadded", join);
      object.addEventListener("childremoved", leave);
      if (isMesh(object) && !isBatchedMesh(object) && !isInstancedMesh(object)) meshes.add(object);
    });
  }
  function leave({ child }: { readonly child: THREE.Object3D }): void {
    selected = null;
    child.traverse((object: THREE.Object3D): void => {
      object.removeEventListener("childadded", join);
      object.removeEventListener("childremoved", leave);
      if (isMesh(object)) meshes.delete(object);
    });
  }
  join({ child: scene });

  return () => {
    if (selected !== null) return selected;
    const rows: { path: string; mesh: THREE.Mesh }[] = [...meshes].map((mesh: THREE.Mesh) =>
      ({ path: inspectionPathOfImplementation(scene, mesh), mesh }));
    selected = new Map(matchers.map(([pattern, matches]): [string, THREE.Mesh[]] =>
      [pattern, rows.filter(({ path }) => matches(path)).map(({ mesh }) => mesh)]));
    return selected;
  };
}
