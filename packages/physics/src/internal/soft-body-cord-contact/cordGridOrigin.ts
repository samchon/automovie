import { CORD_GRID_CELL_LIMIT } from "./CORD_GRID_CELL_LIMIT";

/** Choose a fixed origin when the cord can reach the grid's precision limit. */
export function cordGridOrigin(
  at: number,
  width: number,
  segments: number,
): number {
  // Every frozen link spans at most one cell. Allow room for a live query
  // just outside the frozen range after earlier projections move its ends.
  return Math.abs(at / width) + segments + 4 < CORD_GRID_CELL_LIMIT ? 0 : at;
}
