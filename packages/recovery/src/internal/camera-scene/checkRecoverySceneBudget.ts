import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  AutoMovieRecoverySceneWorkKind,
  IAutoMovieRecoveryCameraSceneBudget,
  IAutoMovieRecoveryError,
  IAutoMovieRecoverySceneWork,
} from "../contracts";

/**
 * Ask whether a scene run may do one more of a counted kind of work.
 *
 * @returns Nothing while the caller's total allows it or no total was given,
 *   else the finding that the total is spent.
 */
export function checkRecoverySceneBudget(
  work: IAutoMovieRecoverySceneWork,
  budget: IAutoMovieRecoveryCameraSceneBudget,
  resource: AutoMovieRecoverySceneWorkKind,
): IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.ISceneBudget> | undefined {
  const field: keyof IAutoMovieRecoveryCameraSceneBudget = FIELDS[resource];
  const limit: number | undefined = budget[field];
  if (limit === undefined || work[resource] < limit) return undefined;
  return {
    success: false,
    value: null,
    errors: [
      {
        domain: "recovery",
        kind: "scene-budget",
        severity: "error",
        path: `$input.budget.${field}`,
        value: { resource, required: work[resource] + 1, limit },
        expected: `At most ${limit} in the whole run.`,
        reason: `camera-scene-budget: ${resource} exhausted`,
        fix: `Raise ${field}, or leave it out to let the scene grow to its end.`,
      },
    ],
  };
}

/** The limit of each count. */
const FIELDS = {
  cameraAttempts: "maxCameraAttempts",
  resectionTrials: "maxTotalResectionTrials",
  triangulations: "maxTriangulations",
  jointFits: "maxJointFits",
} as const satisfies Record<AutoMovieRecoverySceneWorkKind, keyof IAutoMovieRecoveryCameraSceneBudget>;
