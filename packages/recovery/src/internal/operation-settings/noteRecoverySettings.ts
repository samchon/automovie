import type { IAutoMovieRecoveryError } from "@automovie/interface";

/** Carry the settings that were replaced in the `findings` of what the operation made. */
export function noteRecoverySettings<T extends object>(
  value: T,
  found: readonly IAutoMovieRecoveryError.IAdmission[],
): T & { findings?: readonly IAutoMovieRecoveryError.IAdmission[] } {
  return found.length === 0 ? value : { ...value, findings: [...found] };
}
