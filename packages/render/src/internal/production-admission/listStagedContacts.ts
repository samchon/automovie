import type { IAutoMovieMotionInterval, IAutoMovieProductionReader, IAutoMovieStagingReportPair } from "@automovie/interface";

import type { IStagedContact } from "./IStagedContact";

/**
 * List where the bodies of a staging touch or pass each other because its author said
 * so, on the clock of the film.
 *
 * The compiler has tested the bodies themselves, and the depth is what it read. A pair
 * that no statement speaks of, or whose statement was not met, is no contact.
 *
 * @param project Where an interval of the staging is seen, `null` outside the cut.
 */
export function listStagedContacts(
  pairs: readonly IAutoMovieStagingReportPair[],
  project: (interval: IAutoMovieMotionInterval) => IAutoMovieProductionReader.IProjection | null,
): readonly IStagedContact[] {
  return pairs.flatMap(({ a, b, meeting, least, answer: { interval, outcome } }): readonly IStagedContact[] => {
    if (!meeting || outcome.type !== "met") return [];
    const seen: IAutoMovieProductionReader.IProjection | null = project(interval);
    if (!seen) return [];
    const { start, end, endInclusive }: IAutoMovieProductionReader.IProjection = seen;
    return [{ a, b, depth: Math.max(0, -(least?.value ?? 0)), start, end, endInclusive }];
  });
}
