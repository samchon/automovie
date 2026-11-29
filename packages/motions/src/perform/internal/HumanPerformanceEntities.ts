import { AutoMovieEngineEntity } from "@automovie/engine";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSegment,
  IAutoMovieScheduleCue,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * Plans a performance's entities beside its people, the people leading.
 *
 * The entities are planned first, each after the entities it reads
 * (topological order; a cycle is refused), on empty cue tracks, and the people
 * are placed reading them. The cues the placed actions give an entity form
 * its track, in film seconds, ordered by second and then name; a cued entity
 * is planned again on its track and the people placed again against it. The
 * aid must not depend on its own effect, so the second placement's cues must
 * equal the first's, or the performance is refused. A performance with no
 * cue to an entity places its people once.
 */
export namespace HumanPerformanceEntities {
  /*
   * The resolved performance, its entities planned and its people placed
   * against them.
   * Parameter input: The performance's input.
   * Parameter place: Places the people against the entities' readers.
   * Returns: The resolved state.
   * On a repeated or taken id, a read of an unknown id, a read of a
   * performer, a cycle of reads, a cue to an unplaced id, or cues that
   * change when their entity is re-planned.
   */
  export function resolve(
    input: IAutoMovieMotionHumanPerformance.IInput,
    place: (
      entities: ReadonlyMap<string, IAutoMovieMotionEntityReader>,
    ) => IAutoMovieMotionHumanPerformanceState,
  ): IAutoMovieMotionHumanPerformanceState {
    const entities: readonly IAutoMovieMotionHumanPerformance.IEntity[] =
      input.entities ?? [];
    if (entities.length === 0) return place(new Map());
    const order: IAutoMovieMotionHumanPerformance.IEntity[] = ordered(
      input,
      entities,
    );
    const first: IAutoMovieMotionHumanPerformanceState = place(
      planned(order, new Map()),
    );
    const cues: Map<string, IAutoMovieScheduleCue[]> = tracks(input, first);
    if (!entities.some((e: IAutoMovieMotionHumanPerformance.IEntity): boolean => cues.has(e.id))) return first;
    const second: IAutoMovieMotionHumanPerformanceState = place(
      planned(order, cues),
    );
    const again: Map<string, IAutoMovieScheduleCue[]> = tracks(input, second);
    if (JSON.stringify([...again]) !== JSON.stringify([...cues]))
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis: "cues",
        value: [...cues.keys()],
        reason:
          "the cues the people give change once the entities answer them, so an aid depends on its own effect",
        fix: "give the cue at a second that does not depend on the cued entity's answer",
      });
    return second;
  }
}

/*
 * The entities in plan order: each after every entity it reads.
 */
function ordered(
  input: IAutoMovieMotionHumanPerformance.IInput,
  entities: readonly IAutoMovieMotionHumanPerformance.IEntity[],
): IAutoMovieMotionHumanPerformance.IEntity[] {
  const performers: Set<string> = new Set(
    input.performers.map((p: IAutoMovieMotionHumanPerformer): string => p.subject),
  );
  const taken: Set<string> = new Set([
    ...performers,
    ...(input.props ?? []).map((p: IAutoMovieMotionHumanProp): string => p.subject),
  ]);
  const ids: Map<string, number> = new Map();
  entities.forEach(
    (entity: IAutoMovieMotionHumanPerformance.IEntity, i: number): void => {
      if (ids.has(entity.id) || taken.has(entity.id))
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `entities[${i}].id`,
          value: entity.id,
          reason: `"${entity.id}" already names a performer, a prop or an earlier entity`,
          fix: "give each entity an id no performer, prop or other entity takes",
        });
      ids.set(entity.id, i);
    },
  );
  entities.forEach(
    (entity: IAutoMovieMotionHumanPerformance.IEntity, i: number): void => {
      for (const read of entity.reads ?? []) {
        if (performers.has(read))
          throw new AutoMovieMotionHumanRefusal({
            kind: "participant",
            axis: `entities[${i}].reads`,
            value: read,
            reason: `the entity "${entity.id}" reads the performer "${read}", whose actions are placed after every entity`,
            fix: "give the entity a plan that does not read a performer",
          });
        if (!ids.has(read))
          throw new AutoMovieMotionHumanRefusal({
            kind: "participant",
            axis: `entities[${i}].reads`,
            value: read,
            feasible: { kind: "alternatives", values: [...ids.keys()] },
            reason: `the entity "${entity.id}" reads "${read}", which the performance does not plan`,
            fix: "read only entities the performance plans",
          });
      }
    },
  );
  // Kahn's order, ties broken by input order, so it is deterministic.
  const left: Map<string, number> = new Map(
    entities.map((e: IAutoMovieMotionHumanPerformance.IEntity): [string, number] => [
      e.id,
      (e.reads ?? []).length,
    ]),
  );
  const result: IAutoMovieMotionHumanPerformance.IEntity[] = [];
  while (result.length < entities.length) {
    const next: IAutoMovieMotionHumanPerformance.IEntity | undefined =
      entities.find(
        (e: IAutoMovieMotionHumanPerformance.IEntity): boolean => left.get(e.id) === 0 && !result.includes(e),
      );
    if (next === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis: "reads",
        value: entities
          .filter((e: IAutoMovieMotionHumanPerformance.IEntity): boolean => !result.includes(e))
          .map((e: IAutoMovieMotionHumanPerformance.IEntity): string => e.id),
        reason: "the entities read one another in a cycle",
        fix: "break the cycle so one entity's plan reads none of the others",
      });
    result.push(next);
    for (const e of entities)
      if ((e.reads ?? []).includes(next.id))
        left.set(e.id, left.get(e.id)! - 1);
  }
  return result;
}

/*
 * The entities' readers, each planned in order on its cue track with the
 * readers of what it reads.
 */
function planned(
  order: readonly IAutoMovieMotionHumanPerformance.IEntity[],
  cues: ReadonlyMap<string, readonly IAutoMovieScheduleCue[]>,
): Map<string, IAutoMovieMotionEntityReader> {
  const readers: Map<string, IAutoMovieMotionEntityReader> = new Map();
  for (const entity of order) {
    const reads: readonly string[] = entity.reads ?? [];
    const plan: IAutoMovieMotionEntityPlan = entity.plan({
      cues: cues.get(entity.id) ?? [],
      entity: (id: string): IAutoMovieMotionEntityReader => {
        if (!reads.includes(id))
          throw new AutoMovieMotionHumanRefusal({
            kind: "participant",
            axis: "reads",
            value: id,
            feasible: { kind: "alternatives", values: [...reads] },
            reason: `the entity "${entity.id}" reads "${id}" without declaring it`,
            fix: "declare every entity the plan reads in its reads",
          });
        return readers.get(id)!;
      },
    });
    readers.set(entity.id, AutoMovieEngineEntity.reader(plan));
  }
  return readers;
}

/*
 * The cue tracks the placed actions give, by entity: each cue at its action's
 * film start plus its second, inside the action's active span, ordered by
 * second and then name. A cue to an id the performance does not place is
 * refused.
 */
function tracks(
  input: IAutoMovieMotionHumanPerformance.IInput,
  state: IAutoMovieMotionHumanPerformanceState,
): Map<string, IAutoMovieScheduleCue[]> {
  const placed: string[] = [
    ...input.performers.map((p: IAutoMovieMotionHumanPerformer): string => p.subject),
    ...(input.props ?? []).map((p: IAutoMovieMotionHumanProp): string => p.subject),
    ...(input.entities ?? []).map((e: IAutoMovieMotionHumanPerformance.IEntity): string => e.id),
  ];
  const result: Map<string, IAutoMovieScheduleCue[]> = new Map();
  for (const [subject, person] of state.people)
    for (const segment of [...person.segments, ...person.overlays])
      given(segment).forEach(
        (cue: IAutoMovieMotionHumanAuthoring.ICue, k: number): void => {
          if (!placed.includes(cue.entity))
            throw new AutoMovieMotionHumanRefusal({
              kind: "participant",
              axis: `cues[${k}].entity`,
              value: cue.entity,
              feasible: { kind: "alternatives", values: placed },
              reason: `the action cues "${cue.entity}", which the performance does not place`,
              fix: "cue a performer, a prop or an entity the performance places",
              performer: subject,
              act: segment.name,
            });
          const seconds: number = segment.start + cue.seconds;
          if (seconds < segment.entryTime || seconds > segment.end) return;
          const track: IAutoMovieScheduleCue[] = result.get(cue.entity) ?? [];
          track.push({ name: cue.name, seconds });
          result.set(cue.entity, track);
        },
      );
  for (const track of result.values())
    track.sort(
      (a: IAutoMovieScheduleCue, b: IAutoMovieScheduleCue): number =>
        a.seconds - b.seconds || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0),
    );
  return result;
}

/*
 * The cues an action's plan gives.
 */
function given(
  segment: IAutoMovieMotionHumanSegment,
): readonly IAutoMovieMotionHumanAuthoring.ICue[] {
  return segment.plan.cues ?? [];
}
