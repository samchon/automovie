import type { Box3, Mesh } from "three";

import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";

/**
 * Read the world box of what a mesh draws, or undefined when it draws nothing.
 *
 * A rigid mesh gives its geometry's box, an owned skin the exact extent of its
 * pose. A flat box still has an extent; an empty or inverted one has none.
 */
export function readCameraMeshBox(mesh: Mesh): Box3 | undefined {
  if (isAutoMovieSkinnedMesh(mesh)) mesh.computeBoundingBox();
  else if (mesh.geometry.boundingBox === null)
    mesh.geometry.computeBoundingBox();
  const local: Box3 | null = isAutoMovieSkinnedMesh(mesh)
    ? mesh.boundingBox
    : mesh.geometry.boundingBox;
  return local === null || local.isEmpty()
    ? undefined
    : local.clone().applyMatrix4(mesh.matrixWorld);
}
