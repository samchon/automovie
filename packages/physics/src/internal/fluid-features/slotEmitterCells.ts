import type { IAutoMovieFluidDomain } from "@automovie/interface";

/**
 * Number the cells that hold an emitter, each once and in the order of the emitters.
 *
 * @returns The number of each cell by its index in the grid.
 */
export function slotEmitterCells(
  domain: IAutoMovieFluidDomain,
): ReadonlyMap<number, number> {
  const slots: Map<number, number> = new Map();
  for (const { column, row } of domain.emitters) {
    const cell: number = row * domain.grid.columns + column;
    if (!slots.has(cell)) slots.set(cell, slots.size);
  }
  return slots;
}
