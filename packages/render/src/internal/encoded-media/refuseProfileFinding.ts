import type { IAutoMovieProductionProfileFinding } from "@automovie/interface";

/**
 * Refuse a track by the first field that differs from its profile.
 *
 * @throws An `Error` whose message starts with
 *   `unsupported-<media>-profile.<field>` and names both values.
 */
export function refuseProfileFinding(
  findings: readonly IAutoMovieProductionProfileFinding[],
): void {
  const first: IAutoMovieProductionProfileFinding | undefined = findings[0];
  if (first !== undefined)
    throw new Error(
      `unsupported-${first.media}-profile.${first.field}: expected ${first.expected}, observed ${first.observed}.`,
    );
}
