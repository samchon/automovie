import type {
  IAutoMovieRecoveryCameraMapPolicy,
  IAutoMovieRecoveryFeasibleMapLinearization,
  IAutoMovieRecoveryMapJointBlock,
  IAutoMovieRecoveryMapProjection,
  IAutoMovieRecoveryMapState,
  IAutoMovieSimplexAtom,
} from "@automovie/interface";

import { createRecoveryMapTangent } from "../camera-calibration/createRecoveryMapTangent";
import {
  differentiateRecoveryMapTangent,
} from "../camera-calibration/differentiateRecoveryMapTangent";
import { projectRecoveryMapPoint } from "../camera-calibration/projectRecoveryMapPoint";
import { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";

/**
 * Linearize the robust camera-map objective and each retained pixel-error
 * disk.
 */
export function linearizeRecoveryFeasibleMap(
  state: IAutoMovieRecoveryMapState,
  intrinsics: readonly (readonly number[])[],
  policy: IAutoMovieRecoveryCameraMapPolicy,
): IAutoMovieRecoveryFeasibleMapLinearization {
  const cameraWidth: number = 6 * state.poses.length - 7;
  const width: number = cameraWidth + 3 * state.landmarks.length;
  const gradient: number[] = new Array<number>(width).fill(0);
  const constraints: IAutoMovieSimplexAtom[] = [];
  const tangent: [number, number, number][] | null =
    differentiateRecoveryMapTangent(
      state.poses[1]!.translation,
      createRecoveryMapTangent(state.poses[1]!.translation),
    );
  if (tangent === null)
    throw new RecoverySolverRefusal("nonfinite", "camera-map-chart: nonrepresentable seed differential");
  const blocks: (readonly IAutoMovieRecoveryMapJointBlock[])[number][] = [];
  for (let point: number = 0; point < state.landmarks.length; point++) {
    const landmark: (typeof state.landmarks)[number] = state.landmarks[point]!;
    const block: (typeof blocks)[number] = {
      pointRows: [],
      cameraRows: [],
      right: [],
    };
    for (const observation of landmark.observations) {
      const view: number = observation.viewIndex;
      const projection: IAutoMovieRecoveryMapProjection | null =
        projectRecoveryMapPoint(
          state.poses[view]!,
          landmark.point,
          intrinsics[view]!,
        );
      if (projection === null)
        throw new RecoverySolverRefusal("seed", "camera-feasible: nonpositive model depth");
      const r0: number = projection.pixel[0] - observation.pixel[0];
      const r1: number = projection.pixel[1] - observation.pixel[1];
      const norm: number = Math.hypot(r0, r1);
      const normRatio: number = norm / policy.maximumReprojectionErrorPx;
      const offset: number = 1 - normRatio * normRatio;
      if (offset < 0)
        throw new Error("camera-feasible: feasible pixel disk required");
      const hypotenuse: number = Math.hypot(1, norm / policy.lossScalePx);
      const weight: number = 1 / Math.sqrt(hypotenuse);
      const start: number = view === 1 ? 0 : 5 + 6 * (view - 2);
      const cameraCount: number = view === 0 ? 0 : view === 1 ? 5 : 6;
      const indLen: number = cameraCount + 3;
      const indices: number[] = new Array<number>(indLen);
      for (let axis: number = 0; axis < cameraCount; axis++)
        indices[axis] = start + axis;
      const ptBase: number = cameraWidth + 3 * point;
      indices[cameraCount] = ptBase;
      indices[cameraCount + 1] = ptBase + 1;
      indices[cameraCount + 2] = ptBase + 2;
      const values: number[] = new Array<number>(indLen).fill(0);
      const t0 = tangent[0]!;
      const t1 = tangent[1]!;
      const maxErrPx: number = policy.maximumReprojectionErrorPx;
      for (let axis: number = 0; axis < 2; axis++) {
        const resAxis: number = axis === 0 ? r0 : r1;
        const scaledRes: number = (2 * resAxis) / maxErrPx;
        const camera: number[] = new Array<number>(cameraWidth).fill(0);
        const local: number[] = projection.cameraJacobian[axis]!;
        if (view === 1) {
          camera[0] = local[0]!;
          camera[1] = local[1]!;
          camera[2] = local[2]!;
          camera[3] =
            t0[0] * local[3]! + t0[1] * local[4]! + t0[2] * local[5]!;
          camera[4] =
            t1[0] * local[3]! + t1[1] * local[4]! + t1[2] * local[5]!;
        } else if (view >= 2) {
          for (let column: number = 0; column < 6; column++)
            camera[start + column] = local[column]!;
        }
        for (let entry: number = 0; entry < cameraCount; entry++) {
          const col: number = start + entry;
          const deriv: number = camera[col]!;
          gradient[col] = gradient[col]! + (deriv * resAxis) / hypotenuse;
          values[entry] = values[entry]! + scaledRes * (deriv / maxErrPx);
          camera[col] = deriv * weight;
        }
        const ptJac: number[] = projection.pointJacobian[axis]!;
        for (let k: number = 0; k < 3; k++) {
          const deriv: number = ptJac[k]!;
          const gIdx: number = ptBase + k;
          const vIdx: number = cameraCount + k;
          gradient[gIdx] = gradient[gIdx]! + (deriv * resAxis) / hypotenuse;
          values[vIdx] = values[vIdx]! + scaledRes * (deriv / maxErrPx);
        }
        block.cameraRows.push(camera);
        block.pointRows.push([
          ptJac[0]! * weight,
          ptJac[1]! * weight,
          ptJac[2]! * weight,
        ]);
        block.right.push(-resAxis * weight);
      }
      constraints.push({ indices, values, offset });
    }
    blocks.push(block);
  }
  const fullIndices: number[] = new Array<number>(width);
  for (let axis: number = 0; axis < width; axis++) fullIndices[axis] = axis;
  return {
    blocks,
    rows: [
      {
        indices: fullIndices,
        values: gradient,
        offset: 0,
      },
      ...constraints,
    ],
  };
}
