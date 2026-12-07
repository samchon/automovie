import type { IAutoMovieIntent } from "@automovie/interface";

import type { IHumanPlacementDependency } from "./IHumanPlacementDependency";
import type { IHumanRecordedPlacement } from "./IHumanRecordedPlacement";

/** Scoped per-build session for recording or reusing unaffected intent placements. */
export interface IHumanPlacementSession {
  /** Provisional pass: placements captured by intent identity. */
  readonly recorded?: Map<IAutoMovieIntent, IHumanRecordedPlacement>;

  /** Provisional pass: subjects whose placements cannot be reused (overlays, proximity cuts, duplicate intents). */
  readonly unrecordedSubjects?: Set<string>;

  /** Reconciliation pass: clean placements eligible for reuse without calling `playing.template`. */
  readonly reuse?: ReadonlyMap<IAutoMovieIntent, IHumanRecordedPlacement>;

  /** Reconciliation pass: walk-order entry indices placed via reuse so successors verify clean entry states. */
  readonly reusedEntries?: Set<number>;

  /** Currently placing non-trial intent's dependency collector (stacked across nested demands). */
  active?: IHumanPlacementDependency;
}
