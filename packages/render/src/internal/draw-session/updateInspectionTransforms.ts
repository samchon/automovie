import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import { fitCameraAspect } from "../camera-inspection/fitCameraAspect";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";

/** Set the delivery projection and make the placed transforms current. */
export function updateInspectionTransforms(
  subject: IAutoMovieRenderDrawScene,
): void {
  const { scene, camera, width, height } = subject;
  fitCameraAspect(camera, width / height);
  scene.updateMatrixWorld();
  updateWorldPlacement(camera);
}
