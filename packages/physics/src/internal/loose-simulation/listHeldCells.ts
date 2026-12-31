import type { ILooseSheet } from "./ILooseSheet";

/**
 * Tell of each triangle of a sheet whether all of its corners are held, which clamps the sheet along its edge.
 *
 * A row of held points without a held triangle beside it holds places and no slope, so the sheet turns freely about it.
 * What is only sewn to a held point is not held.
 *
 * @param held Whether each point of the request has a prescribed place.
 * @returns `null` where no clamp lies in a sheet that bends.
 */
export function listHeldCells(
  { first, folds, mesh: { cells } }: Pick<ILooseSheet, "first" | "folds" | "mesh">,
  held: readonly boolean[],
): readonly boolean[] | null {
  if (folds.length === 0 || held.length === 0) return null;
  const all: boolean[] = [];
  for (let at: number = 0; at < cells.length; at += 3)
    all.push(held[first + cells[at]] && held[first + cells[at + 1]] && held[first + cells[at + 2]]);
  return all.includes(true) && all.includes(false) ? all : null;
}
