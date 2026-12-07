import type { ISurfaceSwimCoordination } from "./ISurfaceSwimCoordination";

/**
 * The crawl's index of coordination, the lag from one arm's propulsion's end
 * to the other's start as a share of the cycle, negated: a novice's catch-up
 * and an elite's near-opposition (-6.07 % and -1.76 % by level, Chollet et
 * al. 2000 as the research reads them), read on the `sequencing` skill axis.
 */
export const SURFACE_SWIM_CYCLE_COORDINATION: ISurfaceSwimCoordination = {
  novice: -0.0607,
  elite: -0.0176,
};

