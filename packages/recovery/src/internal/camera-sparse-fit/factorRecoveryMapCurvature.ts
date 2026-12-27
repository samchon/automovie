import type {
  IAutoMovieSimplexAtom,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryMapCurvatureBlocks,
  IAutoMovieRecoveryMapCurvatureFit,
  IAutoMovieRecoveryMapTriangularMetric,
} from "../contracts";

import {
  validateRecoveryMapMetricScales,
} from "../camera-calibration/validateRecoveryMapMetricScales";
import { createRecoveryMapTriangularMetric } from "./createRecoveryMapTriangularMetric";
import { validateRecoveryMapMetricRow } from "./validateRecoveryMapMetricRow";

/**
 * Factor a scaled camera/point arrowhead and check whether its fixed
 * physical rows can be whitened.
 */
export function factorRecoveryMapCurvature(
  blocks: IAutoMovieRecoveryMapCurvatureBlocks,
  cameraScales: readonly number[],
  pointScales: readonly (readonly number[])[],
  physicalRows: readonly IAutoMovieSimplexAtom[],
): IAutoMovieRecoveryMapCurvatureFit {
  const cameraWidth: number = cameraScales.length;
  validateRecoveryMapMetricScales(cameraScales, pointScales);
  if (
    blocks.camera.length !== cameraWidth ||
    blocks.points.length !== pointScales.length
  )
    throw new Error(
      "camera-curvature: matching owned arrowhead shapes required",
    );
  for (let axis: number = 0; axis < cameraWidth; axis++) {
    const row: number[] | undefined = blocks.camera[axis];
    if (row?.length !== cameraWidth)
      throw new Error(
        "camera-curvature: matching owned arrowhead shapes required",
      );
  }
  for (let point: number = 0; point < blocks.points.length; point++) {
    const rows: number[][] | undefined = blocks.points[point];
    if (rows?.length !== 3)
      throw new Error(
        "camera-curvature: matching owned arrowhead shapes required",
      );
    for (let axis: number = 0; axis < 3; axis++) {
      const row: number[] | undefined = rows[axis];
      if (row?.length !== cameraWidth + 3)
        throw new Error(
          "camera-curvature: matching owned arrowhead shapes required",
        );
    }
  }
  for (const row of physicalRows)
    validateRecoveryMapMetricRow(row, cameraWidth + 3 * pointScales.length);
  for (const point of blocks.points) {
    const p0: number[] = point[0]!;
    const p1: number[] = point[1]!;
    const p2: number[] = point[2]!;
    for (let axis: number = 0; axis < 3; axis++) {
      const pAxis: number[] = point[axis]!;
      let value: number = pAxis[axis]!;
      for (let previous: number = 0; previous < axis; previous++) {
        const prev: number = point[previous]![axis]!;
        value -= prev * prev;
      }
      if (value <= 0)
        return { metric: null, rows: null, reason: "point-pivot" };
      const root: number = Math.sqrt(value);
      if (root <= 0) return { metric: null, rows: null, reason: "point-pivot" };
      pAxis[axis] = root;
      for (let column: number = axis + 1; column < cameraWidth + 3; column++) {
        value = pAxis[column]!;
        for (let previous: number = 0; previous < axis; previous++)
          value -= point[previous]![axis]! * point[previous]![column]!;
        value /= root;
        // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
        if (Math.abs(value) === Infinity)
          return { metric: null, rows: null, reason: "point-pivot" };
        pAxis[column] = value;
      }
    }
    for (let axis: number = 0; axis < cameraWidth; axis++) {
      const cAxis: number[] = blocks.camera[axis]!;
      const p0a: number = p0[3 + axis]!;
      const p1a: number = p1[3 + axis]!;
      const p2a: number = p2[3 + axis]!;
      for (let column: number = axis; column < cameraWidth; column++) {
        const value: number =
          cAxis[column]! -
          p0a * p0[3 + column]! -
          p1a * p1[3 + column]! -
          p2a * p2[3 + column]!;
        // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
        if (Math.abs(value) === Infinity)
          return { metric: null, rows: null, reason: "camera-pivot" };
        cAxis[column] = value;
      }
    }
  }
  for (let axis: number = 0; axis < cameraWidth; axis++) {
    const cAxis: number[] = blocks.camera[axis]!;
    let value: number = cAxis[axis]!;
    for (let previous: number = 0; previous < axis; previous++) {
      const prev: number = blocks.camera[previous]![axis]!;
      value -= prev * prev;
    }
    if (value <= 0) return { metric: null, rows: null, reason: "camera-pivot" };
    const root: number = Math.sqrt(value);
    if (root <= 0) return { metric: null, rows: null, reason: "camera-pivot" };
    cAxis[axis] = root;
    for (let column: number = axis + 1; column < cameraWidth; column++) {
      value = cAxis[column]!;
      for (let previous: number = 0; previous < axis; previous++)
        value -=
          blocks.camera[previous]![axis]! * blocks.camera[previous]![column]!;
      value /= root;
      // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
      if (Math.abs(value) === Infinity)
        return { metric: null, rows: null, reason: "camera-pivot" };
      cAxis[column] = value;
    }
  }
  const metric: IAutoMovieRecoveryMapTriangularMetric =
    createRecoveryMapTriangularMetric(
      blocks.points,
      blocks.camera,
      pointScales,
      cameraScales,
    );
  const rows: IAutoMovieSimplexAtom[] = [];
  for (const physical of physicalRows) {
    const row: IAutoMovieSimplexAtom | null = metric.tryWhiten(physical);
    if (row === null)
      return { metric: null, rows: null, reason: "row-whitening" };
    rows.push(row);
  }
  return { metric, rows, reason: null };
}
