import type { AutoMovieEngineMotionFrame } from "@automovie/engine";

import type { HumanPostureAt } from "./HumanPostureAt";
import type { IHumanFrameEntityReader } from "./IHumanFrameEntityReader";

/** The actor and the bound providers used by a composed human frame. */
export interface IHumanFrameScope extends AutoMovieEngineMotionFrame.IScope<HumanPostureAt> {
  /** Read a performer or a prop without erasing the prop's checked site reader. */
  reader(entity: string): IHumanFrameEntityReader;
}
