import type {
  IAutoMovieSimplexAtom,
} from "@automovie/interface";
import type { IAutoMovieRecoveryMapTriangularMetric } from "../contracts";

import {
  isRecoveryCameraArithmeticOverflow,
} from "../camera-calibration/isRecoveryCameraArithmeticOverflow";
import {
  validateRecoveryMapMetricScales,
} from "../camera-calibration/validateRecoveryMapMetricScales";
import { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";
import { validateRecoveryMapMetricRow } from "./validateRecoveryMapMetricRow";

/**
 * Bind a point-first upper factor and original positive column scales to
 * physical metric and whitening actions.
 */
export function createRecoveryMapTriangularMetric(
  triangles: readonly (readonly (readonly number[])[])[],
  camera: readonly (readonly number[])[],
  pointScales: readonly (readonly number[])[],
  cameraScales: readonly number[],
): IAutoMovieRecoveryMapTriangularMetric {
  const cameraWidth: number = cameraScales.length;
  const width: number = cameraWidth + 3 * triangles.length;
  validateRecoveryMapMetricScales(cameraScales, pointScales);
  if (camera.length !== cameraWidth || pointScales.length !== triangles.length)
    throw new Error(
      "camera-map: matching owned factor and positive original scales required",
    );
  for (let axis: number = 0; axis < cameraWidth; axis++) {
    const row: readonly number[] | undefined = camera[axis];
    if (row?.length !== cameraWidth)
      throw new Error(
        "camera-map: matching owned factor and positive original scales required",
      );
  }
  for (let point: number = 0; point < triangles.length; point++) {
    const rows: readonly (readonly number[])[] | undefined = triangles[point];
    if (rows?.length !== 3)
      throw new Error(
        "camera-map: matching owned factor and positive original scales required",
      );
    for (let axis: number = 0; axis < 3; axis++) {
      const row: readonly number[] | undefined = rows[axis];
      if (
        row === undefined ||
        row.length < cameraWidth + 3 ||
        row.length > cameraWidth + 4
      )
        throw new Error(
          "camera-map: matching owned factor and positive original scales required",
        );
    }
  }
  function divide(value: number, pivot: number): number {
    const answer: number = value / pivot;
    if (pivot === 0 || isRecoveryCameraArithmeticOverflow(answer))
      throw new RecoverySolverRefusal("nonfinite", "camera-map: unresolved triangular metric action");
    return answer;
  }
  const pointCount: number = triangles.length;
  const pointMark: Uint8Array = new Uint8Array(pointCount);
  const pointList: Int32Array = new Int32Array(pointCount);
  const pointRhs: Float64Array = new Float64Array(3 * pointCount);
  function tryWhiten(row: IAutoMovieSimplexAtom): IAutoMovieSimplexAtom | null {
    validateRecoveryMapMetricRow(row, width);
    const cameraRight: number[] = new Array<number>(cameraWidth).fill(0);
    let touchedPoints: number = 0;
    const rowIndices = row.indices;
    const rowValues = row.values;
    for (let at: number = 0; at < rowIndices.length; at++) {
      const axis: number = rowIndices[at]!;
      if (axis < cameraWidth)
        cameraRight[axis] = rowValues[at]! / cameraScales[axis]!;
      else {
        const rel: number = axis - cameraWidth;
        const point: number = (rel / 3) | 0;
        const local: number = rel - 3 * point;
        const pOff: number = 3 * point;
        if (pointMark[point] === 0) {
          pointMark[point] = 1;
          pointList[touchedPoints++] = point;
          pointRhs[pOff] = 0;
          pointRhs[pOff + 1] = 0;
          pointRhs[pOff + 2] = 0;
        }
        pointRhs[pOff + local] = rowValues[at]! / pointScales[point]![local]!;
      }
    }
    for (let pi: number = 0; pi < touchedPoints; pi++) {
      const point: number = pointList[pi]!;
      const pOff: number = 3 * point;
      const triangular: readonly (readonly number[])[] = triangles[point]!;
      const t0: readonly number[] = triangular[0]!;
      const t1: readonly number[] = triangular[1]!;
      const t2: readonly number[] = triangular[2]!;
      const r0: number = pointRhs[pOff]! / t0[0]!;
      if (t0[0] === 0 || isRecoveryCameraArithmeticOverflow(r0)) {
        for (let k: number = 0; k < touchedPoints; k++)
          pointMark[pointList[k]!] = 0;
        return null;
      }
      const r1: number = (pointRhs[pOff + 1]! - t0[1]! * r0) / t1[1]!;
      if (t1[1] === 0 || isRecoveryCameraArithmeticOverflow(r1)) {
        for (let k: number = 0; k < touchedPoints; k++)
          pointMark[pointList[k]!] = 0;
        return null;
      }
      const r2: number =
        (pointRhs[pOff + 2]! - t0[2]! * r0 - t1[2]! * r1) / t2[2]!;
      if (t2[2] === 0 || isRecoveryCameraArithmeticOverflow(r2)) {
        for (let k: number = 0; k < touchedPoints; k++)
          pointMark[pointList[k]!] = 0;
        return null;
      }
      pointRhs[pOff] = r0;
      pointRhs[pOff + 1] = r1;
      pointRhs[pOff + 2] = r2;
      for (let column: number = 0; column < cameraWidth; column++) {
        let cr: number = cameraRight[column]!;
        cr -= t0[3 + column]! * r0;
        cr -= t1[3 + column]! * r1;
        cr -= t2[3 + column]! * r2;
        cameraRight[column] = cr;
      }
    }
    for (let axis: number = 0; axis < cameraWidth; axis++) {
      let value: number = cameraRight[axis]!;
      for (let previous: number = 0; previous < axis; previous++)
        value -= camera[previous]![axis]! * cameraRight[previous]!;
      const diag: number = camera[axis]![axis]!;
      const solved: number = value / diag;
      cameraRight[axis] = solved;
      if (diag === 0 || isRecoveryCameraArithmeticOverflow(solved)) {
        for (let k: number = 0; k < touchedPoints; k++)
          pointMark[pointList[k]!] = 0;
        return null;
      }
    }
    const outLen: number = cameraWidth + 3 * touchedPoints;
    const indices: number[] = new Array<number>(outLen);
    const values: number[] = cameraRight;
    values.length = outLen;
    for (let axis: number = 0; axis < cameraWidth; axis++) indices[axis] = axis;
    let outAt: number = cameraWidth;
    for (let pi: number = 0; pi < touchedPoints; pi++) {
      const point: number = pointList[pi]!;
      pointMark[point] = 0;
      const pOff: number = 3 * point;
      const baseAxis: number = cameraWidth + pOff;
      indices[outAt] = baseAxis;
      values[outAt] = pointRhs[pOff]!;
      indices[outAt + 1] = baseAxis + 1;
      values[outAt + 1] = pointRhs[pOff + 1]!;
      indices[outAt + 2] = baseAxis + 2;
      values[outAt + 2] = pointRhs[pOff + 2]!;
      outAt += 3;
    }
    return { indices, values, offset: row.offset };
  }
  return {
    width,
    tryWhiten,
    whiten: (row: IAutoMovieSimplexAtom): IAutoMovieSimplexAtom => {
      const result: IAutoMovieSimplexAtom | null = tryWhiten(row);
      if (result === null)
        throw new RecoverySolverRefusal("nonfinite", "camera-map: unresolved triangular metric action");
      return result;
    },
    unwhiten: (step: readonly number[]): number[] => {
      if (step.length !== width)
        throw new Error("camera-map: metric width mismatch");
      const cameraStep: number[] = step.slice(0, cameraWidth);
      for (let axis: number = cameraWidth - 1; axis >= 0; axis--) {
        let value: number = cameraStep[axis]!;
        for (let next: number = axis + 1; next < cameraWidth; next++)
          value -= camera[axis]![next]! * cameraStep[next]!;
        cameraStep[axis] = divide(value, camera[axis]![axis]!);
      }
      const physical: number[] = cameraStep.map(
        (value: number, axis: number): number => value / cameraScales[axis]!,
      );
      for (let point: number = 0; point < triangles.length; point++) {
        const triangle: readonly (readonly number[])[] = triangles[point]!;
        const local: number[] = step.slice(
          cameraWidth + 3 * point,
          cameraWidth + 3 * point + 3,
        );
        for (let axis: number = 2; axis >= 0; axis--) {
          let value: number = local[axis]!;
          for (let column: number = 0; column < cameraWidth; column++)
            value -= triangle[axis]![3 + column]! * cameraStep[column]!;
          for (let next: number = axis + 1; next < 3; next++)
            value -= triangle[axis]![next]! * local[next]!;
          local[axis] = divide(value, triangle[axis]![axis]!);
        }
        for (let axis: number = 0; axis < 3; axis++)
          physical.push(local[axis]! / pointScales[point]![axis]!);
      }
      if (physical.some(isRecoveryCameraArithmeticOverflow))
        throw new RecoverySolverRefusal("nonfinite", "camera-map: nonrepresentable physical step");
      return physical;
    },
    toPhysicalCovector: (value: readonly number[]): number[] => {
      if (value.length !== width)
        throw new Error("camera-map: metric covector width mismatch");
      const physical: number[] = new Array<number>(width).fill(0);
      for (let column: number = 0; column < cameraWidth; column++)
        for (let row: number = 0; row <= column; row++)
          physical[column]! += camera[row]![column]! * value[row]!;
      for (let point: number = 0; point < triangles.length; point++) {
        const triangle: readonly (readonly number[])[] = triangles[point]!;
        for (let row: number = 0; row < 3; row++) {
          const at: number = cameraWidth + 3 * point + row;
          for (let column: number = row; column < 3; column++)
            physical[cameraWidth + 3 * point + column]! +=
              triangle[row]![column]! * value[at]!;
          for (let column: number = 0; column < cameraWidth; column++)
            physical[column]! += triangle[row]![3 + column]! * value[at]!;
        }
        for (let axis: number = 0; axis < 3; axis++)
          physical[cameraWidth + 3 * point + axis]! *=
            pointScales[point]![axis]!;
      }
      for (let axis: number = 0; axis < cameraWidth; axis++)
        physical[axis]! *= cameraScales[axis]!;
      if (physical.some(isRecoveryCameraArithmeticOverflow))
        throw new RecoverySolverRefusal("nonfinite", "camera-map: nonrepresentable physical covector");
      return physical;
    },
  };
}
