/**
 * Count the arithmetic operations of moving rigid bodies through a stretch by a movement that is known as
 * a whole.
 *
 * They are the counts by which `stepLoose` lists the pairs and makes one round, so a request uses up its
 * operations by one measure.
 *
 * @param pairs Pairs of solids that may meet in the span.
 * @param rigids Rigid bodies.
 * @param meets Pairs that are near.
 */
export function countWayWork(
  pairs: number,
  rigids: number,
  meets: number,
): number {
  return 100 * pairs + 2_000 * rigids + 4_000 * meets;
}
