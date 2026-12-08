import type { IAutoMovieRecoveryFeasibleReportCapacity } from "@automovie/interface";

import {
  AutoMovieRecoveryFeasibleCapacityError,
} from "../../observation/AutoMovieRecoveryFeasibleCapacityError";

/**
 * Partition a scene and fit resident budget before retaining diagnostic
 * reports.
 */
export function prepareRecoveryFeasibleReportCapacity(
  sceneEntries: number,
  fitEntries: number,
  persistedReports: number,
): IAutoMovieRecoveryFeasibleReportCapacity {
  const reservedEntries: number = 512 * (persistedReports + 1);
  if (sceneEntries <= 0 || fitEntries <= 0 || persistedReports < 0)
    throw new Error("camera-feasible: safe fixed reporting scope required");
  if (reservedEntries >= sceneEntries)
    throw new AutoMovieRecoveryFeasibleCapacityError("resident");
  return {
    sceneEntries: sceneEntries - reservedEntries,
    fitEntries: Math.min(fitEntries - 512, sceneEntries - reservedEntries),
    reservedEntries,
  };
}
