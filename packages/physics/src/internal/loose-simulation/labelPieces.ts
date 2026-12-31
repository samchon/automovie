import { AutoMovieGeometryDisjointSetOperations } from "@automovie/geometry";

/**
 * Tell for each point to which piece of the matter it belongs, as the least number of a
 * point in that piece.
 *
 * @param width Points of a cell.
 * @param count How many points there are.
 */
export function labelPieces(
  cells: ArrayLike<number>,
  width: number,
  count: number,
): readonly number[] {
  return AutoMovieGeometryDisjointSetOperations.labelDisjointSet(
    count,
    Array.from({ length: cells.length }, (_, at): [number, number] => [
      cells[at - (at % width)],
      cells[at],
    ]),
  );
}
