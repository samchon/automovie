/** Relative pose and derivatives in the current camera gauge. */
export interface IRecoveryPoseModel {
  matrix: number[];
  derivatives: number[][];
  tangent: [number, number, number][];
}
