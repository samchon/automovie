import type { IAutoMovieMotionHumanPerformance } from "@automovie/interface";

import type { ITracks } from "./track/ITracks";

/**
 * The indices in `ahead` (already in topological order) whose cue tracks
 * received cues or that transitively read a dirty `ahead` entity.
 *
 * Follows change-propagating incremental evaluation over a topological order
 * (Kahn 1962, "Topological sorting of large networks", CACM 5(11):558-562;
 * Alpern, Hoover, Rosen, Sweeney and Zadeck 1990, "Incremental evaluation of
 * computational circuits", SODA 1990): clean entities keep their first-pass
 * readers.
 */
export function dirtyAhead(
  entities: readonly IAutoMovieMotionHumanPerformance.IEntity[],
  ahead: readonly number[],
  tracks: ITracks,
): Set<number> {
  const dirtyIndices: Set<number> = new Set<number>();
  const dirtyIds: Set<string> = new Set<string>();
  for (const index of ahead) {
    const entity: IAutoMovieMotionHumanPerformance.IEntity = entities[index]!;
    if (
      tracks.has(entity.id) ||
      (entity.reads ?? []).some((id: string): boolean => dirtyIds.has(id))
    ) {
      dirtyIndices.add(index);
      dirtyIds.add(entity.id);
    }
  }
  return dirtyIndices;
}
