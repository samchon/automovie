import type { IAutoMovieAffordance } from "@automovie/interface";

/**
 * A named stirrup with an explicit two-dimensional tread.
 */
export function stirrup(
  affordances: readonly IAutoMovieAffordance[],
  id: string,
): IAutoMovieAffordance | undefined {
  return affordances.find(
    (item: IAutoMovieAffordance): boolean =>
      item.id === id &&
      item.kind === "stirrup" &&
      item.width !== undefined &&
      item.depth !== undefined,
  );
}
