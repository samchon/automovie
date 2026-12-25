import type {
  IAutoMovieRecoveryCameraSceneInput,
  IAutoMovieRecoveryError,
} from "@automovie/interface";

import { settleRecoverySettings } from "../operation-settings/settleRecoverySettings";
import { settleRecoveryCameraMapControls } from "./settleRecoveryCameraMapControls";
import { settleRecoveryCameraSeedControls } from "./settleRecoveryCameraSeedControls";

/**
 * The input of a camera scene with a meaning in every control. A limit of the
 * whole run without one is read as absent.
 *
 * @param found Takes a finding for each replaced control.
 */
export function settleRecoveryCameraScene(
  given: IAutoMovieRecoveryCameraSceneInput,
  found: { push(finding: IAutoMovieRecoveryError.IAdmission): unknown },
): IAutoMovieRecoveryCameraSceneInput {
  const seed: ReturnType<typeof settleRecoveryCameraSeedControls> = settleRecoveryCameraSeedControls(
    given.seedPolicy,
    given.seedBudget,
    found,
    { policy: "$input.seedPolicy", budget: "$input.seedBudget" },
  );
  const { policy, budget } = settleRecoveryCameraMapControls(
    given.policy,
    given.budget,
    found,
  );
  return {
    ...given,
    seedPolicy: seed.policy,
    seedBudget: seed.budget,
    policy,
    budget: settleRecoverySettings(
      budget,
      "$input.budget",
      ["maxViews", "maxSeedPairs", "maxCameraAttempts", "maxTotalResectionTrials", "maxTriangulations", "maxJointFits"],
      found,
      // One view makes no scene.
      { maxViews: { least: 2, assumed: null } },
    ),
  };
}
