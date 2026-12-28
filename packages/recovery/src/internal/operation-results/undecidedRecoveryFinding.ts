import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type { IAutoMovieRecoveryError } from "../contracts";

/** Record an undecided recovery stop with its measured residual, bound or budget ceiling. */
export function undecidedRecoveryFinding(
  path: string,
  value: IAutoMovieRecoveryError.IUndecidedValue,
  expected: string,
  reason: string,
  fix: string,
): IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.IUndecided> {
  return {
    success: false,
    value: null,
    errors: [
      {
        domain: "recovery",
        kind: "undecided",
        severity: "error",
        path,
        value,
        expected,
        reason,
        fix,
      },
    ],
  };
}
