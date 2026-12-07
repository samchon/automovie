/** The rotation and translation used to linearize a local camera pose. */
export interface IRecoveryPoseModelPose {
  rotation: readonly number[];
  translation: readonly [number, number, number];
}
