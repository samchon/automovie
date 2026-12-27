import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseTension } from "./ILooseTension";
import { squared } from "./squared";

/**
 * Read how far each piece of a cord is drawn, by its cell of the rig.
 *
 * It is read over the whole piece, also when that was divided, because its parts may be as short as they like.
 *
 * @param now Places of its points.
 * @param still Places without strain.
 */
export function strainCord(
  { mesh: { cells, parents } }: Pick<ILooseMatter, "mesh">,
  now: Float64Array,
  still: Float64Array,
): ReadonlyMap<number, ILooseTension> {
  function measure(all: Float64Array, cell: number): number {
    const [a, b]: [number, number] = [
      3 * cells[2 * cell],
      3 * cells[2 * cell + 1],
    ];
    return Math.sqrt(
      squared(all[b] - all[a]) + squared(all[b + 1] - all[a + 1]) + squared(all[b + 2] - all[a + 2]),
    );
  }
  const wholes: Map<number, { long: number; short: number; cell: number; most: number }> = new Map();
  for (const [cell, parent] of parents.entries()) {
    const whole = wholes.get(parent) ?? { long: 0, short: 0, cell, most: 0 };
    wholes.set(parent, whole);
    const [long, short]: [number, number] = [
      measure(now, cell),
      measure(still, cell),
    ];
    whole.long += long;
    whole.short += short;
    if (short > whole.most) [whole.cell, whole.most] = [cell, short];
  }
  return new Map(
    [...wholes].map(([parent, { long, short, cell }]) => [
      parent,
      { strain: long / short - 1, cell, way: [] },
    ]),
  );
}
