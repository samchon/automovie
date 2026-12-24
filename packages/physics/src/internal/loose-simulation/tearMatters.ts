import type { ILooseCase } from "./ILooseCase";
import type { ILooseCut } from "./ILooseCut";
import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseSheet } from "./ILooseSheet";
import type { ILooseState } from "./ILooseState";
import { readBase } from "./readBase";
import { tearSheet } from "./tearSheet";

/**
 * Find where each part tears because it is drawn farther than it bears.
 *
 * A strain is read over a whole cell of the rig, also when it was divided, because the parts of a
 * cut cell may be as short as they like. A strain that stayed counts too. Each part tears at its
 * worst place alone, since that takes the load off the places beside it, and the next step looks
 * again.
 *
 * @returns For each matter the tear, or `null`.
 */
export function tearMatters(
  one: ILooseCase,
  { places, bases }: Pick<ILooseState, "places" | "bases">,
  second: number,
): readonly (ILooseCut | null)[] {
  if (one.matters.every(({ declared: { breaks } }) => breaks === undefined))
    return one.matters.map(() => null);
  const base: Float64Array = readBase(one, bases, second);
  return one.matters.map((matter) => {
    const { declared, first, count } = matter;
    if (declared.breaks === undefined) return null;
    const [now, still]: readonly Float64Array[] = [places, base].map((all) =>
      all.subarray(3 * first, 3 * (first + count)),
    );
    if (declared.type === "cord")
      return tearCord(matter, now, still, declared.breaks, second);
    return isSheet(matter)
      ? tearSheet(matter, now, declared.breaks, second)
      : null;
  });
}

/** Find the piece that is drawn farthest beyond the bound. Its strain is the same all over it, so it parts in its middle. */
function tearCord(
  { mesh: { cells, parents }, rest }: ILooseMatter,
  now: Float64Array,
  still: Float64Array,
  most: number,
  second: number,
): ILooseCut | null {
  function measure(all: Float64Array, cell: number): number {
    const [a, b]: [number, number] = [
      3 * cells[2 * cell],
      3 * cells[2 * cell + 1],
    ];
    return Math.sqrt(
      (all[b] - all[a]) ** 2 + (all[b + 1] - all[a + 1]) ** 2 + (all[b + 2] - all[a + 2]) ** 2,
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
  let worst: { readonly strain: number; readonly cell: number } | null = null;
  for (const { long, short, cell } of wholes.values()) {
    const strain: number = long / short - 1;
    if (strain > most && (!worst ||
      strain > worst.strain))
      worst = { strain, cell };
  }
  if (!worst) return null;
  const { cell } = worst;
  const place: ILooseCut.IPlace = {
    cell,
    place: [0, 1, 2].map(
      (axis) => (rest[3 * cells[2 * cell] + axis] + rest[3 * cells[2 * cell + 1] + axis]) / 2,
    ),
  };
  return { from: place, to: place, second, statement: -1 };
}

function isSheet(matter: ILooseMatter): matter is ILooseSheet {
  return "sheet" in matter;
}
