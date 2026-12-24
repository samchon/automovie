import type { IAutoMovieRecoveryError } from "@automovie/interface";

/** One line about each replaced setting, for an operation that tells what it noticed in lines. */
export function describeRecoverySettings(
  found: readonly IAutoMovieRecoveryError.IAdmission[],
): string[] {
  return found.map(
    ({ path, value, reason }: IAutoMovieRecoveryError.IAdmission): string =>
      `${path} is ${String(value)}. ${reason}`,
  );
}
