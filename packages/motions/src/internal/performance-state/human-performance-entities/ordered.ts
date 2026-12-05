import type { IAutoMovieMotionHumanPerformance, IAutoMovieMotionHumanPerformer, IAutoMovieMotionHumanProp } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/**
 * The entities in plan order, by their places in the performance's list: each
 * after every entity it reads.
 */
export function ordered(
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
