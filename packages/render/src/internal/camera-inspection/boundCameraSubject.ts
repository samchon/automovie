import { Box3, Mesh } from "three";

import { AutoMovieRenderThreeKind } from "../../scene/AutoMovieRenderThreeKind";

/**
 * Enclose the current world geometry of a required subject's admitted meshes.
 *
 * A rigid mesh contributes its geometry box under its world matrix. An owned
 * skin contributes its exact posed local extent, already grown by its float32
 * GPU tolerance, under its world matrix; Three keeps posed skinned positions in
 * the mesh's local frame, so the same world transform applies to both.
 * Parameter meshes: Meshes from listCameraSubjectMeshes, with current
 * world matrices.
 * Returns: A world box in metres, or undefined when the list is empty or any
 * contribution is empty.
 */
export function boundCameraSubject(meshes: readonly Mesh[]): Box3 | undefined {
  const combined: Box3 = new Box3();
  const world: Box3 = new Box3();
  for (const mesh of meshes) {
    if (AutoMovieRenderThreeKind.isAutoMovieSkinnedMesh(mesh))
      mesh.computeBoundingBox();
    else if (mesh.geometry.boundingBox === null)
      mesh.geometry.computeBoundingBox();
    const local: Box3 | null = AutoMovieRenderThreeKind.isAutoMovieSkinnedMesh(
      mesh,
    )
      ? mesh.boundingBox
      : mesh.geometry.boundingBox;
    // An empty or inverted box has no drawn extent; a flat one still frames.
    if (local === null || local.isEmpty()) return undefined;
    world.copy(local).applyMatrix4(mesh.matrixWorld);
    combined.union(world);
  }
  return combined.isEmpty() ? undefined : combined;
}
