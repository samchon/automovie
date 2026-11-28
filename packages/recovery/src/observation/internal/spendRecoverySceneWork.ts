import type {
  AutoMovieRecoverySceneWorkKind,
  IAutoMovieRecoveryCameraSceneBudget,
  IAutoMovieRecoverySceneWork,
} from "@automovie/interface";

/**
 * Charge a nonnegative amount to one scene work category before performing the
 * action. A negative charge or insufficient remaining work throws
 * `RecoverySceneBudget` and keeps the ledger intact.
 */
export function spendRecoverySceneWork(
  work: IAutoMovieRecoverySceneWork,
  budget: IAutoMovieRecoveryCameraSceneBudget,
  kind: AutoMovieRecoverySceneWorkKind,
  amount: number,
): void {
  const { maxJointFits, maxRefinementIterations } = budget;
  // A negative factor allows no joint iterations, even when two negative caps
  // would multiply to a positive limit.
  const jointIterationLimit: number = Math.min(
    Math.max(0, maxJointFits) * Math.max(0, maxRefinementIterations),
    Number.MAX_SAFE_INTEGER,
  );
  const limits: Record<AutoMovieRecoverySceneWorkKind, number> = {
    cameraAttempts: budget.maxCameraAttempts,
    resectionTrials: budget.maxTotalResectionTrials,
    triangulations: budget.maxTriangulations,
    jointFits: budget.maxJointFits,
    linearWork: budget.maxLinearWork,
    jointIterationAttempts: jointIterationLimit,
  };
  const limit: number = limits[kind];
  const spent: number = work[kind];
  if (amount < 0 || amount > limit - spent) {
    const error: Error = new Error(`camera-scene-budget: ${kind} exhausted`);
    error.name = "RecoverySceneBudget";
    throw error;
  }
  work[kind] += amount;
}
