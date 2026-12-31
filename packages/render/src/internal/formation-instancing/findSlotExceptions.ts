import { AutoMovieGeometryPopulationFormation } from "@automovie/geometry";
import type {
  IAutoMovieCompiledFormationHero,
  IAutoMovieFormationSlotMotion,
} from "@automovie/interface";

import type { IPopulationChunk } from "./IPopulationChunk";
import type { ISlotException } from "./ISlotException";
import { heroStandsAt } from "./heroStandsAt";

type Entry = Omit<ISlotException, "sample" | "variation" | "placement">;

/**
 * Find each drawn member that a cue names, a hero replaces for a time or something
 * may carry, so an update visits only these. While its hero stands, a member is not
 * present.
 */
export function findSlotExceptions(
  chunks: readonly IPopulationChunk[],
  cues: readonly IAutoMovieFormationSlotMotion[],
  population: string,
  heroes: readonly IAutoMovieCompiledFormationHero[] = [],
  riders: readonly number[] = [],
): ISlotException[] {
  const named: Set<number> = new Set();
  let minSlot: number = Infinity;
  let maxSlot: number = -Infinity;
  function name(slot: number): void {
    named.add(slot);
    if (slot < minSlot) minSlot = slot;
    if (slot > maxSlot) maxSlot = slot;
  }
  for (const { formation, slots } of cues)
    if (formation === population) for (const slot of slots) name(slot);
  const replaced: Map<number, IAutoMovieCompiledFormationHero> = new Map();
  for (const hero of heroes) {
    replaced.set(hero.slot, hero);
    name(hero.slot);
  }
  for (const slot of riders) name(slot);
  if (named.size === 0) return [];
  const bySlot: Map<number, Entry> = new Map();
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
  const found: Entry[] = [];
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
  return found.map((entry): ISlotException => {
    const { slot } = entry.member.slot;
    const cued: AutoMovieGeometryPopulationFormation.IFormationSlotReader = sample(slot);
    const hero: IAutoMovieCompiledFormationHero | undefined = replaced.get(slot);
    if (hero === undefined)
      return { ...entry, sample: cued, variation: cued.variation, placement: null };
    const { from, to } = hero;
    return {
      ...entry,
      sample: (t) =>
        heroStandsAt(hero, t) ? { ...cued(t), present: false } : cued(t),
      variation: (start, end) => {
        const own = cued.variation(start, end);
        return [from, to].some(
          (second): boolean => second !== undefined && start < second && second <= end,
        )
          ? { offset: 0, turn: 0, ...own, switches: true }
          : own;
      },
      placement: null,
    };
  });
}
