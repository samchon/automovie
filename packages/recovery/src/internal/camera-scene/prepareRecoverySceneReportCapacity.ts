import type {
  IAutoMovieRecoveryFeasibleReportCapacity,
  IAutoMovieRecoverySceneFeasibleRouting,
  IAutoMovieRecoverySceneWork,
} from "@automovie/interface";
import {
  prepareRecoveryFeasibleReportCapacity,
} from "../camera-constraints/prepareRecoveryFeasibleReportCapacity";
import { spendRecoverySceneWork } from "./spendRecoverySceneWork";

/** Reserve fit-report retention inside an admitted scene seed transaction. */
export function prepareRecoverySceneReportCapacity(
  routing: IAutoMovieRecoverySceneFeasibleRouting,
  work: IAutoMovieRecoverySceneWork,
): IAutoMovieRecoverySceneFeasibleRouting {
  spendRecoverySceneWork(
    work,
    routing.execution,
    "linearWork",
    256,
  );
  const reporting: IAutoMovieRecoveryFeasibleReportCapacity =
    prepareRecoveryFeasibleReportCapacity(
      routing.execution.maxResidentLinearEntries,
      routing.feasible.maxResidentLinearEntries,
      routing.declared.maxCameraAttempts + 1,
    );
  return {
    ...routing,
    execution: {
      ...routing.execution,
      maxResidentLinearEntries: reporting.sceneEntries,
    },
    reporting,
  };
}
