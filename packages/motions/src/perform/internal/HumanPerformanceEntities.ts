import { AutoMovieEngineEntity } from "@automovie/engine";
import type {
  IAutoMovieEntry,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSegment,
  IAutoMovieScheduleCue,
} from "@automovie/interface";

import { humanFrameScope } from "../../authoring/internal/humanFrameScope";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanPerformancePlacePerformer } from "./HumanPerformancePlacePerformer";

/*
 * Plans a performance's entities beside its people, the people leading.
 *
 * The entities that read no performer are planned first, each after the
 * entities it reads (topological order; a cycle is refused), on empty cue
 * tracks, and the people are placed reading them. The cues the placed
 * actions give an entity form its track, in film seconds, ordered by second
 * and then name; a cued entity is planned again on its track and the people
 * placed again against it. The aid must not depend on its own effect, so the
 * second placement's cues must equal the first's, or the performance is
 * refused. An entity that reads a performer (a cart a person leads), or an
 * entity that reads such an entity, is planned last, on the placed people,
 * which may therefore not read it.
 */
export namespace HumanPerformanceEntities {
  /*
   * The resolved performance, its entities planned and its people placed
   * against them.
   * Parameter input: The performance's input.
   * Parameter place: Places the people against the entities' readers.
   * Returns: The resolved state, whose entity readers include the led ones.
   * On a repeated or taken id, a read of an unknown id, a cycle of reads, a
   * person reading an entity a performer leads, a cue to an unplaced id, or
   * cues that change when their entity is re-planned.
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
    const led: ReadonlySet<string> = leading(input, order);
    const ahead: IAutoMovieMotionHumanPerformance.IEntity[] = order.filter(
      (e: IAutoMovieMotionHumanPerformance.IEntity): boolean => !led.has(e.id),
    );
    const after: IAutoMovieMotionHumanPerformance.IEntity[] = order.filter(
      (e: IAutoMovieMotionHumanPerformance.IEntity): boolean => led.has(e.id),
    );
    let readers: Map<string, IAutoMovieMotionEntityReader> = planned(
      ahead,
      new Map(),
      pending(after),
    );
    let state: IAutoMovieMotionHumanPerformanceState = place(readers);
    const cues: Map<string, IAutoMovieScheduleCue[]> = tracks(input, state);
    if (
      ahead.some((e: IAutoMovieMotionHumanPerformance.IEntity): boolean =>
        cues.has(e.id),
      )
    ) {
      readers = planned(ahead, cues, pending(after));
      state = place(readers);
      const again: Map<string, IAutoMovieScheduleCue[]> = tracks(input, state);
      if (JSON.stringify([...again]) !== JSON.stringify([...cues]))
        throw new AutoMovieMotionHumanRefusal({
          kind: "participant",
          axis: "cues",
          value: [...cues.keys()],
          reason:
            "the cues the people give change once the entities answer them, so an aid depends on its own effect",
          fix: "give the cue at a second that does not depend on the cued entity's answer",
        });
    }
    // The led entities are planned last, on the placed people; the state's
    // readers gain them, since no person reads them.
    if (after.length !== 0) {
      const people: ReadonlyMap<string, IAutoMovieMotionEntityReader> =
        performers(state);
      const all: Map<string, IAutoMovieMotionEntityReader> = planned(
        after,
        cues,
        new Map([...readers, ...people]),
      );
      for (const entity of after) readers.set(entity.id, all.get(entity.id)!);
    }
    return state;
  }
}
/*
 * The entities in plan order: each after every entity it reads.
 */
function ordered(
  input: IAutoMovieMotionHumanPerformance.IInput,
  entities: readonly IAutoMovieMotionHumanPerformance.IEntity[],
): IAutoMovieMotionHumanPerformance.IEntity[] {
  const performers: string[] = Array.from(input.performers.map((p: IAutoMovieMotionHumanPerformer): string => p.subject)).filter(
(item: string, index: number, list: readonly string[]): boolean => list.indexOf(item) === index,
);
  const taken: string[] = [
    ...performers,
    ...(input.props ?? []).map((p: IAutoMovieMotionHumanProp): string => p.subject),
  ].filter(
(item: string, index: number, list: readonly string[]): boolean => list.indexOf(item) === index,
);
  const ids: Map<string, number> = new Map();
  entities.forEach(
    (entity: IAutoMovieMotionHumanPerformance.IEntity, i: number): void => {
      if (ids.has(entity.id) || taken.includes(entity.id))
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
        if (performers.includes(read)) continue;
        if (!ids.has(read))
          throw new AutoMovieMotionHumanRefusal({
            kind: "participant",
            axis: `entities[${i}].reads`,
            value: read,
            feasible: {
              kind: "alternatives",
              values: [...ids.keys(), ...performers],
            },
            reason: `the entity "${entity.id}" reads "${read}", which the performance neither plans nor places`,
            fix: "read only entities the performance plans or performers it places",
          });
      }
    },
  );
  // Kahn's order, ties broken by input order, so it is deterministic.
  const left: IAutoMovieEntry<string, number>[] = entities.map((e: IAutoMovieMotionHumanPerformance.IEntity): IAutoMovieEntry<string, number> => ({ key: e.id, value: (e.reads ?? []).filter((r: string): boolean => !performers.includes(r))
        .length }));
  const result: IAutoMovieMotionHumanPerformance.IEntity[] = [];
  while (result.length < entities.length) {
    const next: IAutoMovieMotionHumanPerformance.IEntity | undefined =
      entities.find(
        (e: IAutoMovieMotionHumanPerformance.IEntity): boolean => left.findLast((entry: IAutoMovieEntry<string, number>): boolean => entry.key === e.id)?.value === 0 && !result.includes(e),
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
        {
const at: number = left.findIndex((entry: IAutoMovieEntry<string, number>): boolean => entry.key === e.id);
const next: IAutoMovieEntry<string, number> = { key: e.id, value: left.findLast((entry: IAutoMovieEntry<string, number>): boolean => entry.key === e.id)!.value - 1 };
if (at < 0) left.push(next);
else left[at] = next;
}
  }
  return result;
}

/*
 * Which entities a performer leads: those that read a performer, and those
 * that read an entity a performer leads, in plan order.
 */
function leading(
  input: IAutoMovieMotionHumanPerformance.IInput,
  order: readonly IAutoMovieMotionHumanPerformance.IEntity[],
): Set<string> {
  const performers: string[] = Array.from(input.performers.map(
      (p: IAutoMovieMotionHumanPerformer): string => p.subject,
    )).filter(
(item: string, index: number, list: readonly string[]): boolean => list.indexOf(item) === index,
);
  const led: Set<string> = new Set();
  for (const entity of order)
    if (
      (entity.reads ?? []).some(
        (read: string): boolean => performers.includes(read) || led.has(read),
      )
    )
      led.add(entity.id);
  return led;
}

/*
 * Stand-in readers of the entities a performer leads, while the people are
 * placed: a person cannot read an entity planned after the people.
 */
function pending(
  after: readonly IAutoMovieMotionHumanPerformance.IEntity[],
): Map<string, IAutoMovieMotionEntityReader> {
  return new Map(
    after.map(
      (
        entity: IAutoMovieMotionHumanPerformance.IEntity,
      ): [string, IAutoMovieMotionEntityReader] => {
        const refuse: () => never = (): never => {
          throw new AutoMovieMotionHumanRefusal({
            kind: "participant",
            axis: "reads",
            value: entity.id,
            reason: `the entity "${entity.id}" is led by a performer, so it is planned after the people and no person may read it`,
            fix: "read the leading performer instead, or give the entity a plan that reads no performer",
          });
        };
        return [
          entity.id,
          {
            entity: entity.id,
            root: refuse,
            link: refuse,
            site: refuse,
            segment: refuse,
            rate: refuse,
            cycle: refuse,
            instant: refuse,
            claims: refuse,
            restsThrough: refuse,
          },
        ];
      },
    ),
  );
}

/*
 * The placed people's readers, as an entity that reads a performer sees them.
 */
function performers(
  state: IAutoMovieMotionHumanPerformanceState,
): Map<string, IAutoMovieMotionEntityReader> {
  const read: (subject: string) => IAutoMovieMotionHumanPerformerReader =
    HumanPerformancePlacePerformer(
      state,
      "",
      (): never => {
        throw new Error("The performance's own reads have no acting performer");
      },
      new Map(),
      (_: string, otherwise: string): string => otherwise,
    );
  return new Map(
    [...state.people.keys()].map(
      (subject: string): [string, IAutoMovieMotionEntityReader] => [
        subject,
        humanFrameScope.performer(subject, read(subject)),
      ],
    ),
  );
}

/*
 * The entities' readers, each planned in order on its cue track with the
 * readers of what it reads, over the readers already given.
 */
function planned(
  order: readonly IAutoMovieMotionHumanPerformance.IEntity[],
  cues: ReadonlyMap<string, readonly IAutoMovieScheduleCue[]>,
  given: ReadonlyMap<string, IAutoMovieMotionEntityReader>,
): Map<string, IAutoMovieMotionEntityReader> {
  const readers: Map<string, IAutoMovieMotionEntityReader> = new Map(given);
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
  return segment.motion.cues;
}
