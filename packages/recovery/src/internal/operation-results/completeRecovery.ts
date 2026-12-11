import type {
  AutoMovieRecoveryOperator,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryResult,
} from "@automovie/interface";

import { recoveryFinding } from "./recoveryFinding";

/** Report usable recovery output and retain the coverage diagnostics. */
export function completeRecovery<T>(
  operator: AutoMovieRecoveryOperator,
  type: IAutoMovieRecoveryResult.ICompleted<T>["type"],
  value: T,
  diagnostics: readonly string[],
): IAutoMovieRecoveryResult.ICompleted<T> {
  const warnings: IAutoMovieRecoveryError[] = diagnostics.map(
    (reason: string): IAutoMovieRecoveryError =>
      recoveryFinding(operator, "coverage", reason),
  );
  return {
    success: true,
    type,
    operator,
    value,
    ...(warnings.length === 0 ? {} : { warnings }),
  };
}
