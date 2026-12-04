import type {
  AutoMovieVector2Tuple,
  IAutoMovieRegisteredPlanarCurvePiece,
} from "@automovie/interface";

/** Counts the planar scalar representation in saved piece order. */
export function countRecoveryCompactScalars(
  pieces: readonly IAutoMovieRegisteredPlanarCurvePiece[],
): number {
  let total: number = 0;
  let previous: Readonly<AutoMovieVector2Tuple> | undefined;
  for (const piece of pieces) {
    total += 2 * piece.controls.length + 3;
    const first: Readonly<AutoMovieVector2Tuple> = piece.controls[0]!;
    if (
      previous !== undefined &&
      previous[0] === first[0] &&
      previous[1] === first[1]
    )
      total -= 2;
    previous = piece.controls.at(-1)!;
  }
  return total;
}
