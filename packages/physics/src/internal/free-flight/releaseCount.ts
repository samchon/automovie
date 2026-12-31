import { TRIES } from "./TRIES";

/** Count the distinct sets of attached ties, or zero beyond the enclosure budget. */
export function releaseCount(ties: number): number {
  let count = 1;
  for (let i = 0; i < ties; ++i) {
    count *= 2;
    if (count > TRIES) return 0;
  }
  return count;
}
