import type { IAutoMovieRecoveryError } from "@automovie/interface";

/** Name a wrong part of the input at its source and keep the observed value. */
export function recoveryAdmissionFinding(
  path: string,
  value: unknown,
  expected: string,
  reason: string,
  fix: string,
): IAutoMovieRecoveryError.IAdmission {
  return {
    domain: "recovery",
    kind: "admission",
    severity: "error",
    path,
    value,
    expected,
    reason,
    fix,
  };
}
