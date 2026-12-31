import { Box3, type Mesh } from "three";

import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import { readCameraMeshBox } from "./readCameraMeshBox";

/**
 * Enclose the current world geometry of a required subject's admitted meshes.
 *
 * A rigid mesh contributes its geometry box under its world matrix. An owned
 * skin contributes its exact posed local extent, already grown by its float32
 * GPU tolerance, under its world matrix; Three keeps posed skinned positions in
 * the mesh's local frame, so the same world transform applies to both.
 *
 * @param meshes Meshes from listCameraSubjectMeshes, with current
 *   world matrices.
 * @returns A world box in metres, or undefined when the list is empty, any
 *   contribution is empty or the pose of a skin does not decide its picture.
 */
export function boundCameraSubject(meshes: readonly Mesh[]): Box3 | undefined {
  const combined: Box3 = new Box3();
  for (const mesh of meshes) {
    const world: Box3 | undefined = readCameraMeshBox(mesh);
    if (
      world === undefined ||
      (isAutoMovieSkinnedMesh(mesh) && !mesh.decides("picture"))
    )
      return undefined;
    combined.union(world);
  }
  return combined.isEmpty() ? undefined : combined;
}
