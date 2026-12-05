/**
 * The sword point's peak speed in an attack, metres a second, novice and
 * elite: 2.6 and 3.2 in the lunge (Chen et al. 2017, PLoS ONE, a scoping
 * review of fencing biomechanics, as the research records it). A cut's edge
 * speed is provisional: 6 and 10, under the 9.89 m/s 95th percentile of a
 * knife slash (Bleetman, Watson and Horsfall 2003, as the research records
 * it). A row whose implement has a measured speed of its own cuts at that
 * instead (`cutAt`).
 */
export const HUMAN_SWORD_SPEED: Readonly<
  Record<SPEEDEntryItem, readonly [number, number]>
> = { thrust: [2.6, 3.2], cut: [6, 10] };

/**
 * The alternatives of `SPEEDEntryItem`'s site.
 */
type SPEEDEntryItem = "thrust" | "cut";
