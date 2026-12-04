import { AutoMovieEngineEntity } from "@automovie/engine";
import type {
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

import * as humanFrameScope from "../../internal/reference-frames/humanFrameScope";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanPerformancePlacePerformer } from "../../internal/human-performance-reading/HumanPerformancePlacePerformer";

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
      entities: readonly IAutoMovieMotionHumanPerformanceState.IPlannedEntity[],
    ) => IAutoMovieMotionHumanPerformanceState,
  ): IAutoMovieMotionHumanPerformanceState {
    const entities: readonly IAutoMovieMotionHumanPerformance.IEntity[] =
      input.entities ?? [];
    if (entities.length === 0) return place([]);
    const order: readonly number[] = ordered(input, entities);
    const led: readonly boolean[] = leading(input, entities, order);
    const ahead: readonly number[] = order.filter(
      (index: number): boolean => !led[index]!,
    );
    const after: readonly number[] = order.filter(
      (index: number): boolean => led[index]!,
    );
    const first: IAutoMovieMotionHumanPerformanceState.IPlannedEntity[] =
      pending(entities, led);
    plan(first, ahead, [], []);
    const state: IAutoMovieMotionHumanPerformanceState = place(first);
    const cues: readonly IGiven[] = given(input, state);
    const answered: IAutoMovieMotionHumanPerformanceState = ahead.some(
      (index: number): boolean =>
        track(cues, entities[index]!.id).length !== 0,
    )
      ? answer(input, place, pending(entities, led), ahead, cues)
      : state;
    // The led entities are planned last, on the placed people; the state's
    // readers gain them, since no person reads them.
    if (after.length !== 0)
      plan(answered.entities, after, cues, performers(answered));
    return answered;
  }
}

/*
 * A cue a placed action gives.
 */
interface IGiven {
  /* The subject it is given to. */
  subject: string;

  /* The cue, in film seconds. */
  cue: IAutoMovieScheduleCue;
}

/*
 * The people placed again against the entities planned again on the cues given
 * them; the cues must then be the same.
 */
function answer(
  input: IAutoMovieMotionHumanPerformance.IInput,
  place: (
    entities: readonly IAutoMovieMotionHumanPerformanceState.IPlannedEntity[],
  ) => IAutoMovieMotionHumanPerformanceState,
  entities: readonly IAutoMovieMotionHumanPerformanceState.IPlannedEntity[],
  ahead: readonly number[],
  cues: readonly IGiven[],
): IAutoMovieMotionHumanPerformanceState {
  plan(entities, ahead, cues, []);
  const state: IAutoMovieMotionHumanPerformanceState = place(entities);
  const subjects: readonly string[] = cued(cues);
  const again: readonly IGiven[] = given(input, state);
  if (
    JSON.stringify(cued(again)) !== JSON.stringify(subjects) ||
    subjects.some(
      (subject: string): boolean =>
        JSON.stringify(track(again, subject)) !==
        JSON.stringify(track(cues, subject)),
    )
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "cues",
      value: [...subjects],
      reason:
        "the cues the people give change once the entities answer them, so an aid depends on its own effect",
      fix: "give the cue at a second that does not depend on the cued entity's answer",
    });
  return state;
}

/*
 * The entities in plan order, by their places in the performance's list: each
 * after every entity it reads.
 */
function ordered(
  input: IAutoMovieMotionHumanPerformance.IInput,
  entities: readonly IAutoMovieMotionHumanPerformance.IEntity[],
): readonly number[] {
  const performers: readonly string[] = input.performers
    .map((p: IAutoMovieMotionHumanPerformer): string => p.subject)
    .filter(
      (subject: string, i: number, all: readonly string[]): boolean =>
        all.indexOf(subject) === i,
    );
  const taken: readonly string[] = [
    ...performers,
    ...(input.props ?? []).map(
      (p: IAutoMovieMotionHumanProp): string => p.subject,
    ),
  ];
  const ids: readonly string[] = entities.map(
    ({ id }: IAutoMovieMotionHumanPerformance.IEntity): string => id,
  );
  entities.forEach(
    (entity: IAutoMovieMotionHumanPerformance.IEntity, i: number): void => {
      if (ids.indexOf(entity.id) < i || taken.includes(entity.id))
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `entities[${i}].id`,
          value: entity.id,
          reason: `"${entity.id}" already names a performer, a prop or an earlier entity`,
          fix: "give each entity an id no performer, prop or other entity takes",
        });
    },
  );
  entities.forEach(
    (entity: IAutoMovieMotionHumanPerformance.IEntity, i: number): void => {
      for (const read of entity.reads ?? []) {
        if (performers.includes(read)) continue;
        if (!ids.includes(read))
          throw new AutoMovieMotionHumanRefusal({
            kind: "participant",
            axis: `entities[${i}].reads`,
            value: read,
            feasible: {
              kind: "alternatives",
              values: [...ids, ...performers],
            },
            reason: `the entity "${entity.id}" reads "${read}", which the performance neither plans nor places`,
            fix: "read only entities the performance plans or performers it places",
          });
      }
    },
  );
  // Kahn's order, ties broken by input order, so it is deterministic.
  const left: number[] = entities.map(
    (e: IAutoMovieMotionHumanPerformance.IEntity): number =>
      (e.reads ?? []).filter((r: string): boolean => !performers.includes(r))
        .length,
  );
  const result: number[] = [];
  while (result.length < entities.length) {
    const next: number = left.findIndex(
      (count: number, i: number): boolean =>
        count === 0 && !result.includes(i),
    );
    if (next === -1)
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis: "reads",
        value: ids.filter(
          (_id: string, i: number): boolean => !result.includes(i),
        ),
        reason: "the entities read one another in a cycle",
        fix: "break the cycle so one entity's plan reads none of the others",
      });
    result.push(next);
    entities.forEach(
      (e: IAutoMovieMotionHumanPerformance.IEntity, i: number): void => {
        if ((e.reads ?? []).includes(ids[next]!)) --left[i]!;
      },
    );
  }
  return result;
}

/*
 * Whether a performer leads each entity: whether it reads a performer, or an
 * entity a performer leads, taken in plan order.
 */
function leading(
  input: IAutoMovieMotionHumanPerformance.IInput,
  entities: readonly IAutoMovieMotionHumanPerformance.IEntity[],
  order: readonly number[],
): readonly boolean[] {
  const led: boolean[] = entities.map((): boolean => false);
  for (const index of order)
    led[index] = (entities[index]!.reads ?? []).some(
      (read: string): boolean =>
        input.performers.some(
          (p: IAutoMovieMotionHumanPerformer): boolean => p.subject === read,
        ) ||
        entities.some(
          (e: IAutoMovieMotionHumanPerformance.IEntity, i: number): boolean =>
            e.id === read && led[i]!,
        ),
    );
  return led;
}

/*
 * The entities unplanned. One that a performer leads stands in as a reader that
 * refuses, while the people are placed, since a person cannot read an entity
 * planned after the people.
 */
function pending(
  entities: readonly IAutoMovieMotionHumanPerformance.IEntity[],
  led: readonly boolean[],
): IAutoMovieMotionHumanPerformanceState.IPlannedEntity[] {
  return entities.map(
    (
      entity: IAutoMovieMotionHumanPerformance.IEntity,
      i: number,
    ): IAutoMovieMotionHumanPerformanceState.IPlannedEntity => {
      if (!led[i]!) return { entity, reader: undefined };
      const refuse: () => never = (): never => {
        throw new AutoMovieMotionHumanRefusal({
          kind: "participant",
          axis: "reads",
          value: entity.id,
          reason: `the entity "${entity.id}" is led by a performer, so it is planned after the people and no person may read it`,
          fix: "read the leading performer instead, or give the entity a plan that reads no performer",
        });
      };
      return {
        entity,
        reader: {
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
      };
    },
  );
}

/*
 * The placed people's readers, as an entity that reads a performer sees them.
 */
function performers(
  state: IAutoMovieMotionHumanPerformanceState,
): readonly IAutoMovieMotionEntityReader[] {
  const read: (subject: string) => IAutoMovieMotionHumanPerformerReader =
    HumanPerformancePlacePerformer(
      state,
      "",
      (): never => {
        throw new Error("The performance's own reads have no acting performer");
      },
      undefined,
      (_: string, otherwise: string): string => otherwise,
    );
  return state.people.map(
    ({
      performer: { subject },
    }: IAutoMovieMotionHumanSegment.IPerson): IAutoMovieMotionEntityReader =>
      humanFrameScope.performer(subject, read(subject)),
  );
}

/*
 * Plan entities in order, each on its cue track with the readers of what it
 * reads: a person, or an entity planned before it.
 */
function plan(
  entities: readonly IAutoMovieMotionHumanPerformanceState.IPlannedEntity[],
  order: readonly number[],
  cues: readonly IGiven[],
  people: readonly IAutoMovieMotionEntityReader[],
): void {
  for (const index of order) {
    const planned: IAutoMovieMotionHumanPerformanceState.IPlannedEntity =
      entities[index]!;
    const entity: IAutoMovieMotionHumanPerformance.IEntity = planned.entity;
    const reads: readonly string[] = entity.reads ?? [];
    planned.reader = AutoMovieEngineEntity.prepareReader(
      entity.plan({
        cues: track(cues, entity.id),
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
          const person: IAutoMovieMotionEntityReader | undefined = people.find(
            (reader: IAutoMovieMotionEntityReader): boolean => reader.entity === id,
          );
          if (person !== undefined) return person;
          return entities.find(
            (other: IAutoMovieMotionHumanPerformanceState.IPlannedEntity): boolean =>
              other.entity.id === id,
          )!.reader!;
        },
      }),
    );
  }
}

/*
 * The cues the placed actions give, in walk order: each cue at its action's
 * film start plus its second, inside the action's active span. A cue to an id
 * the performance does not place is refused.
 */
function given(
  input: IAutoMovieMotionHumanPerformance.IInput,
  state: IAutoMovieMotionHumanPerformanceState,
): readonly IGiven[] {
  const placed: string[] = [
    ...input.performers.map(
      (p: IAutoMovieMotionHumanPerformer): string => p.subject,
    ),
    ...(input.props ?? []).map(
      (p: IAutoMovieMotionHumanProp): string => p.subject,
    ),
    ...(input.entities ?? []).map(
      (e: IAutoMovieMotionHumanPerformance.IEntity): string => e.id,
    ),
  ];
  return state.people.flatMap(
    (person: IAutoMovieMotionHumanSegment.IPerson): readonly IGiven[] =>
      [...person.segments, ...person.overlays].flatMap(
        (segment: IAutoMovieMotionHumanSegment): readonly IGiven[] =>
          segment.motion.cues.flatMap(
            (
              cue: IAutoMovieMotionHumanAuthoring.ICue,
              k: number,
            ): readonly IGiven[] => {
              if (!placed.includes(cue.entity))
                throw new AutoMovieMotionHumanRefusal({
                  kind: "participant",
                  axis: `cues[${k}].entity`,
                  value: cue.entity,
                  feasible: { kind: "alternatives", values: placed },
                  reason: `the action cues "${cue.entity}", which the performance does not place`,
                  fix: "cue a performer, a prop or an entity the performance places",
                  performer: person.performer.subject,
                  act: segment.name,
                });
              const time: number = segment.offset + cue.time;
              return time < segment.entryTime || time > segment.end
                ? []
                : [
                    {
                      subject: cue.entity,
                      cue: { name: cue.name, time: time },
                    },
                  ];
            },
          ),
      ),
  );
}

/*
 * The subjects given a cue, in the order of their first ones.
 */
function cued(cues: readonly IGiven[]): readonly string[] {
  return cues
    .map(({ subject }: IGiven): string => subject)
    .filter(
      (subject: string, i: number, all: readonly string[]): boolean =>
        all.indexOf(subject) === i,
    );
}

/*
 * A subject's cue track, ordered by second and then name.
 */
function track(
  cues: readonly IGiven[],
  subject: string,
): readonly IAutoMovieScheduleCue[] {
  return cues
    .filter((each: IGiven): boolean => each.subject === subject)
    .map(({ cue }: IGiven): IAutoMovieScheduleCue => cue)
    .sort(
      (a: IAutoMovieScheduleCue, b: IAutoMovieScheduleCue): number =>
        a.time - b.time ||
        (a.name < b.name ? -1 : a.name > b.name ? 1 : 0),
    );
}
