import type {
  AutoMovieRecoveryOperator,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryResult,
} from "@automovie/interface";

import { recoveryFinding } from "./recoveryFinding";

/** Report why recovery stopped before producing usable output. */
export function terminateRecovery(
  operator: AutoMovieRecoveryOperator,
  type: IAutoMovieRecoveryResult.ITerminated["type"],
  diagnostics: readonly string[],
): IAutoMovieRecoveryResult.ITerminated {
  return {
    success: false,
    operator,
    type,
    value: null,
    errors: diagnostics.map(
      (reason: string): IAutoMovieRecoveryError =>
        recoveryFinding(operator, type, reason),
    ),
  };
}
