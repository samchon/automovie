import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";

/** Set the delivery projection and make the placed transforms current. */
export function updateInspectionTransforms(
  subject: IAutoMovieRenderDrawScene,
): void {
  const { scene, camera, width, height } = subject;
  const aspect: number = width / height;
  if (camera.aspect !== aspect) {
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  }
  scene.updateMatrixWorld();
  camera.updateWorldMatrix(true, false);
}
