import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMatrix3,
} from "@automovie/geometry";

import type { IRecoveryInverseCameraChart } from "./IRecoveryInverseCameraChart";
import type { IRecoveryPoseModel } from "./IRecoveryPoseModel";
import type { IRecoveryPoseModelPose } from "./IRecoveryPoseModelPose";
import { createRecoveryMapTangent } from "./createRecoveryMapTangent";

/**
 * Build the pixel epipolar matrix and five local derivatives from the
 * direction of a two-view translation.
 */
export function createRecoveryPoseModel(
  pose: IRecoveryPoseModelPose,
  first: IRecoveryInverseCameraChart,
  second: IRecoveryInverseCameraChart,
): IRecoveryPoseModel {
  const tangent: [number, number, number][] = createRecoveryMapTangent(
    pose.translation,
  );
  const length: number = AutoMovieGeometryMath.hypot(...pose.translation);
  const tx: number[] = AutoMovieGeometryMatrix3.skew(
    pose.translation.map((value: number): number => value / length),
  );
  const inverseTranspose: number[] = AutoMovieGeometryMatrix3.transpose(
    second.inverse,
  );
  const essentials: number[][] = [
    AutoMovieGeometryMatrix3.multiply(tx, pose.rotation),
  ];
  for (const axis of [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ])
    essentials.push(
      AutoMovieGeometryMatrix3.multiply(
        tx,
        AutoMovieGeometryMatrix3.multiply(
          AutoMovieGeometryMatrix3.skew(axis),
          pose.rotation,
        ),
      ),
    );
  for (const direction of tangent)
    essentials.push(
      AutoMovieGeometryMatrix3.multiply(
        AutoMovieGeometryMatrix3.skew(direction),
        pose.rotation,
      ),
    );
  const matrices: number[][] = essentials.map((essential: number[]): number[] =>
    AutoMovieGeometryMatrix3.multiply(
      inverseTranspose,
      AutoMovieGeometryMatrix3.multiply(essential, first.inverse),
    ),
  );
  return { matrix: matrices[0]!, derivatives: matrices.slice(1), tangent };
}
