/** Rounded operation count for one step of sheets and volumes, as in stepLoose. */
export function meshSweepCost(
  corners: number,
  pairs: number,
  points: number,
  candidates: number,
): number {
  // Each candidate keeps two indices, either a point and a face or two edges.
  return 400 * (corners + pairs) + 100 * (points + 2 * candidates);
}
