import type { IHumanBodyFitRowsReading } from "./IHumanBodyFitRowsReading";

/*
 * Each bearing part's lowest support candidate at a reading: the point the
 * part rests on, every other candidate of it kept out of the floor.
 * Parameter r: The reading.
 * Returns: Indices into the reading's heights, one per bearing part that has
 * a candidate.
 */
export function humanBodyFitLowest(r: IHumanBodyFitRowsReading): number[] {
  if (r.members.length === 0) return [];
  if (r.members.length === 1) {
    if (r.members[0] === undefined) return [];
    const mine: number[] = Array.from(r.members[0]).filter(
(item: number, index: number, list: readonly number[]): boolean => list.indexOf(item) === index,
);
    let best: number = -1;
    r.heights.forEach((h: number, c: number): void => {
      if (mine.includes(r.of[c]!) && (best < 0 || h < r.heights[best]!)) best = c;
    });
    return best < 0 ? [] : [best];
  }

  // Preserve every part's original candidate order while visiting a
  // candidate only for parts that actually own its shape.
  const owners: Map<number, number[]> = new Map();
  const out: number[] = r.members.map((): number => -1);
  r.members.forEach((shapes: number[], k: number): void => {
    for (const shape of shapes) {
      const parts: number[] | undefined = owners.get(shape);
      if (parts === undefined) owners.set(shape, [k]);
      else if (parts[parts.length - 1] !== k) parts.push(k);
    }
  });
  r.heights.forEach((h: number, c: number): void => {
    const parts: number[] | undefined = owners.get(r.of[c]!);
    if (parts === undefined) return;
    for (const k of parts) {
      const best: number = out[k]!;
      if (best < 0 || h < r.heights[best]!) out[k] = c;
    }
  });
  return out.filter((c: number): boolean => c >= 0);
}
