import * as THREE from "three";

import { AutoMovieRenderThreeKind } from "../../scene/AutoMovieRenderThreeKind";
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
    if (AutoMovieRenderThreeKind.isMesh(object)) meshes.push(object);
  });
  return meshes;
}
