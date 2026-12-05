import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

import { prepareHumanPropSite } from "../object-articulation/prepareHumanPropSite";

/** The named site readers of a resolved prop, using its displayed frame. */
export function prepareHumanPropSites(
  state: IAutoMovieMotionHumanPerformanceState.IPropState,
  frame: IAutoMovieMotionHumanPropReader["frame"],
): (id: string) => ReturnType<typeof prepareHumanPropSite> {
  const sites = new Map<string, ReturnType<typeof prepareHumanPropSite>>();
  return (id: string): ReturnType<typeof prepareHumanPropSite> => {
    const known = sites.get(id);
    if (known !== undefined) return known;
    const site = prepareHumanPropSite(state, frame, id);
    sites.set(id, site);
    return site;
  };
}
