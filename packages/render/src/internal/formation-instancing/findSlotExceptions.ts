import { AutoMovieGeometryPopulationFormation } from "@automovie/geometry";
import type { IAutoMovieFormationSlotMotion } from "@automovie/interface";

import type { IPopulationChunk } from "./IPopulationChunk";
import type { ISlotException } from "./ISlotException";

/** Find each drawn member that a cue names, so an update visits only these. */
export function findSlotExceptions(
  chunks: readonly IPopulationChunk[],
  cues: readonly IAutoMovieFormationSlotMotion[],
  population: string,
): ISlotException[] {
  const named: ReadonlySet<number> = new Set(
    cues.flatMap(({ formation, slots }): number[] =>
      formation === population ? slots : [],
    ),
  );
  const found = [...named].flatMap(
    (slot): Omit<ISlotException, "sample" | "placement">[] => {
      const chunk: IPopulationChunk | undefined = chunks.find(
        ({ runtime: { start, count } }): boolean =>
          slot >= start && slot < start + count,
      );
      for (const batch of chunk?.batches ?? []) {
        const index: number = batch.members.findIndex(
          (member): boolean => member.slot.slot === slot,
        );
        if (index !== -1)
          return [{ chunk: chunk!, batch, index, member: batch.members[index]! }];
      }
      return [];
    },
  );
  const sample =
    AutoMovieGeometryPopulationFormation.prepareSampleFormationSlotMotions(
      cues,
      population,
      found.map(({ member }): number => member.slot.slot),
    );
  return found.map(
    (entry): ISlotException => ({
      ...entry,
      sample: sample(entry.member.slot.slot),
      placement: null,
    }),
  );
}
