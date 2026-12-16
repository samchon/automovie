import type {
  IAutoMovieIntent,
  IAutoMovieMotionHumanPerformance,
} from "@automovie/interface";

import type { IHumanPlacementSession } from "../../performance-state/IHumanPlacementSession";
import type { IHumanRecordedPlacement } from "../../performance-state/IHumanRecordedPlacement";

/**
 * Propagate dirtiness across the performer dependency graph from changed
 * entities and force targets. Keep clean performers and the independent
 * prefix before a changed action's first consumer.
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
  const blocked: Set<string> = new Set(dirtyForceSubjects);
  for (const subject of session.unrecordedSubjects ?? []) blocked.add(subject);
  for (const group of input.groupContacts ?? [])
    for (const member of group.members) blocked.add(member);
  if (input.layers !== undefined)
    for (const [subject, layers] of Object.entries(input.layers))
      if (layers.length !== 0) blocked.add(subject);

  const dirty: Set<string> = new Set(blocked);
  const changed: Set<IHumanRecordedPlacement> = new Set();
  const dependents: Map<string, Set<string>> = new Map();
  for (const placement of recorded.values()) {
    const { subject, dependency } = placement;
    if (dependency.readOpaque) {
      blocked.add(subject);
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
      changed.add(placement);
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
  // Records are inserted as each segment is committed. A changed segment
  // can affect every later entry pose, rate and cut on that performer.
  // Cross-performer reads can form cycles, so keep their original fallback.
  // Placement also checks the actual reused predecessor and cut at replay.
  for (const [intent, placement] of recorded) {
    const { subject, dependency } = placement;
    if (dirty.has(subject)) {
      if (blocked.has(subject)) continue;
      if (!placement.baseIndependent || changed.has(placement) ||
          dependency.readPerformers.size !== 0 || dependency.readForces) {
        blocked.add(subject);
        continue;
      }
    }
    reusable.set(intent, placement);
  }
  return reusable;
}
