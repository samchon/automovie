import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryMapMetric,
} from "@automovie/interface";

import { createRecoveryMapTriangularMetric } from "./createRecoveryMapTriangularMetric";

/** Retain the scaled upper arrowhead factor of a point-first bundle QR. */
export function createRecoveryMapMetric(
  triangles: readonly (readonly (readonly number[])[])[],
  reduced: readonly (readonly number[])[],
  pointScales: readonly (readonly number[])[],
  cameraScales: readonly number[],
  budget: IAutoMovieRecoveryCameraMapBudget,
): IAutoMovieRecoveryMapMetric {
  const cameraWidth: number = cameraScales.length;
  const camera: number[][] = AutoMovieGeometryMath.reduceQrDesign(
    reduced,
    new Array<number>(reduced.length).fill(0),
    {
      maxEntries: budget.maxLinearEntries,
      maxWork: reduced.length * cameraWidth * (cameraWidth + 1),
    },
  ).rows;
  return createRecoveryMapTriangularMetric(
    triangles,
    camera,
    pointScales,
    cameraScales,
  );
}
