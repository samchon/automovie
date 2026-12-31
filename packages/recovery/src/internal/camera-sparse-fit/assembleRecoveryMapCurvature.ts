import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieRecoveryCameraMapPolicy,
  IAutoMovieRecoveryMapCurvatureBlocks,
  IAutoMovieRecoveryMapLocalCurvature,
  IAutoMovieRecoveryMapMetricScales,
  IAutoMovieRecoveryMapState,
  IAutoMovieRecoveryUntiltedEstimate,
} from "../contracts";

import type { IRecoveryMapCameraBlock } from "../camera-calibration/IRecoveryMapCameraBlock";
import { countRecoveryMapCameraUnknowns } from "../camera-calibration/countRecoveryMapCameraUnknowns";
import { createRecoveryMapTangent } from "../camera-calibration/createRecoveryMapTangent";
import {
  differentiateRecoveryMapProjection,
} from "../camera-calibration/differentiateRecoveryMapProjection";
import { layoutRecoveryMapCameras } from "../camera-calibration/layoutRecoveryMapCameras";
import {
  validateRecoveryMapMetricScales,
} from "../camera-calibration/validateRecoveryMapMetricScales";

/**
 * Assemble the lagged fixed-dual curvature blocks in the original-design
 * scaled coordinates.
 */
export function assembleRecoveryMapCurvature(
  state: IAutoMovieRecoveryMapState,
  intrinsics: readonly (readonly number[])[],
  policy: IAutoMovieRecoveryCameraMapPolicy,
  seed: IAutoMovieRecoveryUntiltedEstimate,
  scales: IAutoMovieRecoveryMapMetricScales,
  damping: number,
): IAutoMovieRecoveryMapCurvatureBlocks | null {
  const cameraWidth: number = scales.cameraScales.length;
  if (
    cameraWidth !== countRecoveryMapCameraUnknowns(state.poses.length) ||
    scales.pointScales.length !== state.landmarks.length ||
    seed.width !== cameraWidth + 3 * state.landmarks.length ||
    damping < 0
  )
    throw new Error(
      "camera-curvature: matching current scales and original population required",
    );
  validateRecoveryMapMetricScales(scales.cameraScales, scales.pointScales);
  const camera: number[][] = new Array<number[]>(cameraWidth);
  for (let axis: number = 0; axis < cameraWidth; axis++) {
    const rowArr: number[] = new Array<number>(cameraWidth).fill(0);
    rowArr[axis] = damping;
    camera[axis] = rowArr;
  }
  const points: number[][][] = new Array<number[][]>(state.landmarks.length);
  for (let p: number = 0; p < state.landmarks.length; p++) {
    const pBlock: number[][] = new Array<number[]>(3);
    for (let axis: number = 0; axis < 3; axis++) {
      const rowArr: number[] = new Array<number>(cameraWidth + 3).fill(0);
      rowArr[axis] = damping;
      pBlock[axis] = rowArr;
    }
    points[p] = pBlock;
  }
  const layout: IRecoveryMapCameraBlock[] = layoutRecoveryMapCameras(
    state.poses.length,
  );
  // An empty basis holds a camera, two directions turn it about the origin and
  // no basis leaves it free.
  const tangents: ([number, number, number][] | null)[] = layout.map(
    (
      block: IRecoveryMapCameraBlock,
      view: number,
    ): [number, number, number][] | null =>
      block.freedom === "fixed"
        ? []
        : block.freedom === "direction"
          ? createRecoveryMapTangent(state.poses[view]!.translation)
          : null,
  );
  let row: number = 0,
    selected: number = 0;
  for (let point: number = 0; point < state.landmarks.length; point++) {
    const landmark: (typeof state.landmarks)[number] = state.landmarks[point]!;
    const pBlock: number[][] = points[point]!;
    const pScales: readonly number[] = scales.pointScales[point]!;
    for (const observation of landmark.observations) {
      row++;
      const lambda: number =
        seed.selected[selected] === row ? seed.multipliers[selected++]! : 0;
      const view: number = observation.viewIndex;
      const local: IAutoMovieRecoveryMapLocalCurvature | null =
        differentiateRecoveryMapProjection(
          state.poses[view]!,
          landmark.point,
          intrinsics[view]!,
          tangents[view]!,
        );
      if (local === null) return null;
      const jac0: number[] = local.jacobian[0]!;
      const jac1: number[] = local.jacobian[1]!;
      const hess0: number[][] = local.hessians[0]!;
      const hess1: number[][] = local.hessians[1]!;
      const count: number = jac0.length - 3;
      const start: number = layout[view]!.offset;
      const r0: number = local.pixel[0] - observation.pixel[0];
      const r1: number = local.pixel[1] - observation.pixel[1];
      const h: number = AutoMovieGeometryMath.hypot(
        1,
        AutoMovieGeometryMath.hypot(r0, r1) / policy.lossScalePx,
      );
      const inverse: number = 1 / h;
      const disk: number =
        (2 * lambda) /
        policy.maximumReprojectionErrorPx /
        policy.maximumReprojectionErrorPx;
      const robust: number =
        (inverse / policy.lossScalePx / policy.lossScalePx) * inverse * inverse;
      // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
      if (h === Infinity || disk === Infinity || robust === Infinity)
        return null;
      const invPlusDisk: number = inverse + disk;
      const dim: number = count + 3;
      const camScales: readonly number[] = scales.cameraScales;
      for (let axis: number = 0; axis < dim; axis++) {
        const j0a: number = jac0[axis]!;
        const j1a: number = jac1[axis]!;
        const h0a: number[] = hess0[axis]!;
        const h1a: number[] = hess1[axis]!;
        const firstResidual: number = r0 * j0a + r1 * j1a;
        const axisInCam: boolean = axis < count;
        const firstScale: number = axisInCam
          ? camScales[start + axis]!
          : pScales[axis - count]!;
        const camRow: number[] | undefined = axisInCam
          ? camera[start + axis]
          : undefined;
        const pAxisRow: number[] | undefined = axisInCam
          ? undefined
          : pBlock[axis - count];
        for (let other: number = axis; other < dim; other++) {
          const j0b: number = jac0[other]!;
          const j1b: number = jac1[other]!;
          let value: number =
            invPlusDisk * j0a * j0b +
            invPlusDisk * r0 * h0a[other]! +
            (invPlusDisk * j1a * j1b + invPlusDisk * r1 * h1a[other]!);
          const secondResidual: number = r0 * j0b + r1 * j1b;
          value -= robust * firstResidual * secondResidual;
          const otherInCam: boolean = other < count;
          const secondScale: number = otherInCam
            ? camScales[start + other]!
            : pScales[other - count]!;
          value = value / firstScale / secondScale;
          // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
          if (Math.abs(value) === Infinity) return null;
          let target: number[];
          let column: number;
          if (otherInCam) {
            target = camRow!;
            column = start + other;
          } else if (axisInCam) {
            target = pBlock[other - count]!;
            column = 3 + start + axis;
          } else {
            target = pAxisRow!;
            column = other - count;
          }
          const total: number = target[column]! + value;
          target[column] = total;
          // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
          if (Math.abs(total) === Infinity) return null;
        }
      }
    }
  }
  if (row + 1 !== seed.rowCount || selected !== seed.selected.length)
    throw new Error(
      "camera-curvature: unchanged original row identity required",
    );
  return { camera, points };
}
