import type { IWaySite } from "./IWaySite";
import { leanAlong } from "./leanAlong";

/** Tell how each departure of a site grows with each freedom: the two shifts, and the free one where there is one. */
export function siteSlopes(
  { directions, free }: IWaySite,
  leans: Float64Array,
): readonly Float64Array[] {
  const shifts: readonly Float64Array[] = directions.map((direction) =>
    leanAlong(leans, direction),
  );
  return free === null ? shifts : [...shifts, free];
}
