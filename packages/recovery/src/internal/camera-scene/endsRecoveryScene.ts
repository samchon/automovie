import type { IAutoMovieRecoveryError } from "@automovie/interface";

/**
 * Whether a finding ends the whole scene run, since the caller cancelled it or
 * one of its totals is spent. Any other finding refuses one step only.
 */
export function endsRecoveryScene(
  errors: readonly IAutoMovieRecoveryError[],
): boolean {
  return errors.some(
    ({ kind }: IAutoMovieRecoveryError): boolean => kind === "cancelled" || kind === "scene-budget",
  );
}
