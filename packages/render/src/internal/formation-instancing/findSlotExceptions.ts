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
  const named: Set<number> = new Set();
  let minSlot: number = Infinity;
  let maxSlot: number = -Infinity;
  for (const { formation, slots } of cues) {
    if (formation !== population) continue;
    for (const slot of slots) {
      named.add(slot);
      if (slot < minSlot) minSlot = slot;
      if (slot > maxSlot) maxSlot = slot;
    }
  }
  if (named.size === 0) return [];
  const bySlot: Map<number, Omit<ISlotException, "sample" | "placement">> =
    new Map();
  for (const chunk of chunks) {
    const { start, count } = chunk.runtime;
    if (start > maxSlot || start + count - 1 < minSlot) continue;
    for (const batch of chunk.batches) {
      const members = batch.members;
      for (let index: number = 0; index < members.length; ++index) {
        const member = members[index]!;
        const slot: number = member.slot.slot;
        if (named.has(slot) && !bySlot.has(slot))
          bySlot.set(slot, { chunk, batch, index, member });
      }
    }
  }
  const found: Omit<ISlotException, "sample" | "placement">[] = [];
  for (const slot of named) {
    const entry = bySlot.get(slot);
    if (entry !== undefined) found.push(entry);
  }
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
