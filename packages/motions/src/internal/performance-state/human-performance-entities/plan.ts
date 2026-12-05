import { AutoMovieEngineEntity } from "@automovie/engine";
import type { IAutoMovieMotionHumanPerformanceState, IAutoMovieMotionEntityReader, IAutoMovieMotionHumanPerformance } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

import type { track } from "./track";

/**
 * Plan entities in order, each on its cue track with the readers of what it
 * reads: a person, or an entity planned before it.
 */
export function plan(
  entities: readonly IAutoMovieMotionHumanPerformanceState.IPlannedEntity[],
  order: readonly number[],
  tracks: ReturnType<typeof track>,
  people: readonly IAutoMovieMotionEntityReader[],
): void {
  for (const index of order) {
    const planned: IAutoMovieMotionHumanPerformanceState.IPlannedEntity =
      entities[index]!;
    const entity: IAutoMovieMotionHumanPerformance.IEntity = planned.entity;
    const reads: readonly string[] = entity.reads ?? [];
    planned.reader = AutoMovieEngineEntity.prepareReader(
      entity.plan({
        cues: tracks.read(entity.id),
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
