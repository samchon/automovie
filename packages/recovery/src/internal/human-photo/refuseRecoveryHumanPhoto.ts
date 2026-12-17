import type { IAutoMovieRecoveryError } from "@automovie/interface";

/** One photo observation's refusal, addressed at its input path. */
export function refuseRecoveryHumanPhoto(
  path: string,
  value: unknown,
  expected: string,
  fix: string,
): IAutoMovieRecoveryError.IAdmission {
  return {
    domain: "recovery",
    kind: "admission",
    severity: "error",
    path,
    value,
    expected,
    reason: "human-photo-admission: " + expected,
    fix,
  };
}
