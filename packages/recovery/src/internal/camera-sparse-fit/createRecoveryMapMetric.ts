import type { IAutoMovieRecoveryMapMetric } from "@automovie/interface";

import { reduceRecoveryDesign } from "../least-squares/reduceRecoveryDesign";
import { createRecoveryMapTriangularMetric } from "./createRecoveryMapTriangularMetric";

/** Retain the scaled upper arrowhead factor of a point-first bundle QR. */
export function createRecoveryMapMetric(
  triangles: readonly (readonly (readonly number[])[])[],
  reduced: readonly (readonly number[])[],
  pointScales: readonly (readonly number[])[],
  cameraScales: readonly number[],
): IAutoMovieRecoveryMapMetric {
  const camera: number[][] = reduceRecoveryDesign(
    reduced,
    new Array<number>(reduced.length).fill(0),
  ).rows;
  return createRecoveryMapTriangularMetric(
    triangles,
    camera,
    pointScales,
    cameraScales,
  );
}
