import type { IHumanBodyFitRowsReading } from "./IHumanBodyFitRowsReading";

/*
 * Each bearing part's lowest support candidate at a reading: the point the
 * part rests on, every other candidate of it kept out of the floor.
 * Parameter members: Each bearing part's shapes (`IReading.members`).
 * Returns: The reader, from a reading, of indices into its heights, one per
 * bearing part that has a candidate.
 */
export function prepareHumanBodyFitLowest(
  members: IHumanBodyFitRowsReading["members"],
): (r: Pick<IHumanBodyFitRowsReading, "heights" | "of">) => number[] {
  if (members.length === 0) return (): number[] => [];
  if (members.length === 1) {
    const mine: number[] | undefined = members[0];
    if (mine === undefined) return (): number[] => [];
    const owned: boolean[] = [];
    for (const shape of mine) owned[shape] = true;
    return ({
      heights,
      of,
    }: Pick<IHumanBodyFitRowsReading, "heights" | "of">): number[] => {
      let best: number = -1;
      heights.forEach((h: number, c: number): void => {
        if (owned[of[c]!] === true && (best < 0 || h < heights[best]!))
          best = c;
      });
      return best < 0 ? [] : [best];
    };
  }

  // Preserve every part's original candidate order while visiting a
  // candidate only for parts that actually own its shape.
  const owners: (number[] | undefined)[] = [];
  members.forEach((shapes: number[], k: number): void => {
    for (const shape of shapes) {
      const parts: number[] | undefined = owners[shape];
      if (parts === undefined) owners[shape] = [k];
      else if (parts[parts.length - 1] !== k) parts.push(k);
    }
  });
  return ({
    heights,
    of,
  }: Pick<IHumanBodyFitRowsReading, "heights" | "of">): number[] => {
    const out: number[] = members.map((): number => -1);
    heights.forEach((h: number, c: number): void => {
      const parts: number[] | undefined = owners[of[c]!];
      if (parts === undefined) return;
      for (const k of parts) {
        const best: number = out[k]!;
        if (best < 0 || h < heights[best]!) out[k] = c;
      }
    });
    return out.filter((c: number): boolean => c >= 0);
  };
}
