import type { AutoMovieCoreMotionFrame } from "@automovie/core";

import type { HumanPostureAt } from "./HumanPostureAt";
import type { IHumanFrameEntityReader } from "./IHumanFrameEntityReader";

/** The actor and the bound providers used by a composed human frame. */
export interface IHumanFrameScope extends AutoMovieCoreMotionFrame.IScope<HumanPostureAt> {
  /** Read a performer or a prop without erasing the prop's checked site reader. */
  reader(entity: string): IHumanFrameEntityReader;
}
