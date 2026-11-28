import * as THREE from "three";

import { AutoMovieRenderThreeKind } from "../AutoMovieRenderThreeKind";
import type { AutoMovieRenderModeMesh } from "./AutoMovieRenderModeMesh";

/*
 * Collects actual mesh projections in deterministic traversal order without
 * altering their state.
 */
export function collectRenderModeMeshes(
  root: THREE.Object3D,
): AutoMovieRenderModeMesh[] {
  const meshes: AutoMovieRenderModeMesh[] = [];
  root.traverse((object: THREE.Object3D<THREE.Object3DEventMap>): void => {
    if (isMeshLike(object)) meshes.push(object);
  });
  return meshes;
}

function isMeshLike(object: THREE.Object3D): object is AutoMovieRenderModeMesh {
  return AutoMovieRenderThreeKind.isMesh(object);
}
