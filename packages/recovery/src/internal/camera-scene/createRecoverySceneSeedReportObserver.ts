import type {
  IAutoMovieRecoveryCameraSceneBudget,
  IAutoMovieRecoveryCameraSceneEstimate,
  IAutoMovieRecoveryMapJointFit,
  IAutoMovieRecoverySceneWork,
} from "@automovie/interface";
import type { RecoverySceneSeedReportObserver } from "./RecoverySceneSeedReportObserver";
import { spendRecoverySceneWork } from "./spendRecoverySceneWork";

/**
 * Create the observer that transfers the latest completed seed fit into the
 * refusal report target.
 */
export function createRecoverySceneSeedReportObserver(
  target: Pick<IAutoMovieRecoveryCameraSceneEstimate, "refusedSeedJoint">,
  work: IAutoMovieRecoverySceneWork,
  budget: IAutoMovieRecoveryCameraSceneBudget,
): RecoverySceneSeedReportObserver {
  spendRecoverySceneWork(work, budget, "linearWork", 32);
  let pending: boolean = false;
  return (
    _points: number,
    _observations: number,
    report: IAutoMovieRecoveryMapJointFit | null,
  ): void => {
    if (!pending) {
      spendRecoverySceneWork(
        work,
        budget,
        "linearWork",
        64,
      );
      pending = true;
      return;
    }
    if (report === null)
      throw new Error("camera-scene-report: completed seed report required");
    target.refusedSeedJoint = report;
    pending = false;
  };
}
