import type { ILooseCase } from "./ILooseCase";
import type { ILooseCross } from "./ILooseCross";
import type { ILooseWeave } from "./ILooseWeave";

/**
 * Find what two pieces of cords do where they meet, or `null` when they do not.
 *
 * Two pieces of one chain that are so near along it that even a straight cord holds both within its
 * width bend against each other, and do not meet.
 */
export function findCross(
  { cords, owners, pieces, lengths }: Pick<ILooseCase, "cords" | "owners" | "pieces" | "lengths">,
  { crosses, chains: { chains, along, rings } }: ILooseWeave,
  a: number,
  b: number,
): ILooseCross | null {
  if (a === b) return null;
  const [one, other]: readonly number[] = [owners[pieces[2 * a]], owners[pieces[2 * b]]].sort(
    (x, y) => x - y,
  );
  const cross: ILooseCross | undefined = crosses.get(
    one * cords.length + other,
  );
  if (!cross) return null;
  if (chains[a] !== chains[b]) return cross;
  const [low, high]: [number, number] = along[a] < along[b] ? [a, b] : [b, a];
  const forth: number = along[high] - along[low] - lengths[low];
  const back: number = rings[a] - along[high] - lengths[high] + along[low];
  return Math.min(forth, back) <= (cross.near * Math.PI) / 2 ? null : cross;
}
