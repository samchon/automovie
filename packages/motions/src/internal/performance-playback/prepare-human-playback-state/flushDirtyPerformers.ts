import type {
  IAutoMovieIntent,
  IAutoMovieMotionHumanPerformance,
} from "@automovie/interface";

import type { IHumanPlacementSession } from "../../performance-state/IHumanPlacementSession";
import type { IHumanRecordedPlacement } from "../../performance-state/IHumanRecordedPlacement";

/**
 * Propagate dirtiness across the performer dependency graph from changed
 * entities and force targets, returning only the clean performers' recorded
 * placements.
 *
 * Follows change-propagating incremental circuit evaluation (Alpern, Hoover,
 * Rosen, Sweeney and Zadeck 1990, "Incremental evaluation of computational
 * circuits", SODA 1990): dirty flags propagate strictly along read edges so
 * independent performers reuse their provisional placements unchanged.
 */
export function flushDirtyPerformers(
  input: IAutoMovieMotionHumanPerformance.IInput,
  session: IHumanPlacementSession,
  dirtyEntityIds: ReadonlySet<string>,
  dirtyForceSubjects: ReadonlySet<string>,
): ReadonlyMap<IAutoMovieIntent, IHumanRecordedPlacement> {
  const recorded: ReadonlyMap<IAutoMovieIntent, IHumanRecordedPlacement> =
    session.recorded ?? new Map();
  const dirty: Set<string> = new Set<string>(dirtyForceSubjects);
  for (const subject of session.unrecordedSubjects ?? []) dirty.add(subject);
  for (const group of input.groupContacts ?? [])
    for (const member of group.members) dirty.add(member);
  if (input.layers !== undefined)
    for (const [subject, layers] of Object.entries(input.layers))
      if (layers.length !== 0) dirty.add(subject);

  const dependents: Map<string, Set<string>> = new Map();
  for (const placement of recorded.values()) {
    const { subject, dependency } = placement;
    if (
      dependency.readOpaque ||
      (dependency.readForces && dirtyForceSubjects.has(subject))
    ) {
      dirty.add(subject);
      continue;
    }
    let readsDirtyEntity: boolean = false;
    for (const entityId of dependency.readEntities)
      if (dirtyEntityIds.has(entityId)) {
        readsDirtyEntity = true;
        break;
      }
    if (readsDirtyEntity) {
      dirty.add(subject);
      continue;
    }
    for (const target of dependency.readPerformers) {
      const readers: Set<string> | undefined = dependents.get(target);
      if (readers === undefined) dependents.set(target, new Set([subject]));
      else readers.add(subject);
    }
  }

  const queue: string[] = [...dirty];
  for (let head: number = 0; head < queue.length; ++head) {
    const current: string = queue[head]!;
    const readers: ReadonlySet<string> | undefined = dependents.get(current);
    if (readers === undefined) continue;
    for (const reader of readers) {
      if (dirty.has(reader)) continue;
      dirty.add(reader);
      queue.push(reader);
    }
  }

  const reusable: Map<IAutoMovieIntent, IHumanRecordedPlacement> = new Map();
  for (const [intent, placement] of recorded)
    if (!dirty.has(placement.subject)) reusable.set(intent, placement);
  return reusable;
}
