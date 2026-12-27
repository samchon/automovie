import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieSimplexAtom,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryCameraMapPolicy,
  IAutoMovieRecoveryFeasibleMapLinearization,
  IAutoMovieRecoveryMapJointBlock,
  IAutoMovieRecoveryMapProjection,
  IAutoMovieRecoveryMapState,
} from "../contracts";

import type { IRecoveryMapCameraBlock } from "../camera-calibration/IRecoveryMapCameraBlock";
import { countRecoveryMapCameraUnknowns } from "../camera-calibration/countRecoveryMapCameraUnknowns";
import { differentiateRecoveryMapCameras } from "../camera-calibration/differentiateRecoveryMapCameras";
import { layoutRecoveryMapCameras } from "../camera-calibration/layoutRecoveryMapCameras";
import { projectRecoveryMapCameraRow } from "../camera-calibration/projectRecoveryMapCameraRow";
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
  const layout: IRecoveryMapCameraBlock[] = layoutRecoveryMapCameras(
    state.poses.length,
  );
  const cameraWidth: number = countRecoveryMapCameraUnknowns(
    state.poses.length,
  );
  const width: number = cameraWidth + 3 * state.landmarks.length;
  const gradient: number[] = new Array<number>(width).fill(0);
  const constraints: IAutoMovieSimplexAtom[] = [];
  const tangents: ([number, number, number][] | null)[] =
    differentiateRecoveryMapCameras(layout, state.poses);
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
      const norm: number = AutoMovieGeometryMath.hypot(r0, r1);
      const normRatio: number = norm / policy.maximumReprojectionErrorPx;
      const offset: number = 1 - normRatio * normRatio;
      if (offset < 0)
        throw new Error("camera-feasible: feasible pixel disk required");
      const hypotenuse: number = AutoMovieGeometryMath.hypot(
        1,
        norm / policy.lossScalePx,
      );
      const weight: number = 1 / Math.sqrt(hypotenuse);
      const { offset: start, size: cameraCount }: IRecoveryMapCameraBlock = layout[view]!;
      const indLen: number = cameraCount + 3;
      const indices: number[] = new Array<number>(indLen);
      for (let axis: number = 0; axis < cameraCount; axis++)
        indices[axis] = start + axis;
      const ptBase: number = cameraWidth + 3 * point;
      indices[cameraCount] = ptBase;
      indices[cameraCount + 1] = ptBase + 1;
      indices[cameraCount + 2] = ptBase + 2;
      const values: number[] = new Array<number>(indLen).fill(0);
      const maxErrPx: number = policy.maximumReprojectionErrorPx;
      for (let axis: number = 0; axis < 2; axis++) {
        const resAxis: number = axis === 0 ? r0 : r1;
        const scaledRes: number = (2 * resAxis) / maxErrPx;
        const camera: number[] = new Array<number>(cameraWidth).fill(0);
        const local: number[] =
          projectRecoveryMapCameraRow(
            layout[view]!,
            tangents[view]!,
            projection.cameraJacobian[axis]!,
          );
        for (let entry: number = 0; entry < cameraCount; entry++) {
          const col: number = start + entry;
          const deriv: number = local[entry]!;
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
