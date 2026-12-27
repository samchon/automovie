import type { Frustum, Matrix4, Object3D } from "three";

import type { ICameraRayCandidate } from "./ICameraRayCandidate";

/** Camera projection and drawable bounds shared by one headless sample. */
export interface ICameraRayScene {
  projection: Matrix4;
  inverse: Matrix4;
  frustum: Frustum;
  candidates: readonly ICameraRayCandidate[];

  /** Judge one displayed object alone, or undefined when the camera draws nothing of it. */
  judge: (object: Object3D) => ICameraRayCandidate | undefined;
}
