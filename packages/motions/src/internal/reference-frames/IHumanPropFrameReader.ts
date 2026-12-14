import type { AutoMovieCoreMotionFrame } from "@automovie/core";
import type { IAutoMovieMotionHumanPropReader } from "@automovie/interface";

import type { HumanPostureAt } from "./HumanPostureAt";

/** Resolve an authored material site on the posed prop. */
export interface IHumanPropFrameReader extends AutoMovieCoreMotionFrame.IReader<HumanPostureAt> {
  type: "prop";
  prepareSite: NonNullable<IAutoMovieMotionHumanPropReader["prepareSite"]>;
}
