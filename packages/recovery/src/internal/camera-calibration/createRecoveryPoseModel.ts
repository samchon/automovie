import { AutoMovieGeometryMatrix3, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";
import type { IRecoveryInverseCameraChart } from "./IRecoveryInverseCameraChart";
import type { IRecoveryPoseModel } from "./IRecoveryPoseModel";
import type { IRecoveryPoseModelPose } from "./IRecoveryPoseModelPose";

/**
 * Build the pixel epipolar matrix and five local derivatives from a
 * near-unit two-view translation.
 */
export function createRecoveryPoseModel(
  pose: IRecoveryPoseModelPose,
  first: IRecoveryInverseCameraChart,
  second: IRecoveryInverseCameraChart,
): IRecoveryPoseModel {
  const t: readonly [number, number, number] = pose.translation;
  if (Math.abs(Math.hypot(...t) - 1) > 1e-10)
    throw new Error("camera-refinement: translation must have unit gauge");
  let least: number = 0;
  for (let at: number = 1; at < 3; at++)
    if (Math.abs(t[at]!) < Math.abs(t[least]!)) least = at;
  const projection: number[] = t.map(
    (value: number, at: number): number =>
      (at === least ? 1 : 0) - value * t[least]!,
  );
  const norm: number = Math.hypot(...projection);
  if (norm <= 0) throw new RecoverySolverRefusal("singular", "camera-refinement: unresolved tangent basis");
  const a: [number, number, number] = [
    projection[0]! / norm,
    projection[1]! / norm,
    projection[2]! / norm,
  ];
  const b: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(
    { x: t[0], y: t[1], z: t[2] },
    { x: a[0], y: a[1], z: a[2] },
  );
  const tangent: [number, number, number][] = [a, [b.x, b.y, b.z]];
  const tx: number[] = AutoMovieGeometryMatrix3.skew(t);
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
