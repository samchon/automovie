import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { IAimEntry as IRopeLineAimEntry } from "./IAimEntry";

/**
 * The staged action's root and fallback target reader.
 */
export interface IAim {
  /**
   * Root of the character on the climb's entering frame.
   */
  entry: IRopeLineAimEntry;

  /**
   * Resolve any unstaged target on its film clock.
   */
  prepareAim: IAutoMovieMotionHumanActionContext["prepareAim"];
}
