import { AutoMovieEngineMotionFrame } from "@automovie/engine";

import type { HumanFrameBefore } from "../../authoring/internal/HumanFrameBefore";
import type { HumanFrameDelay } from "../../authoring/internal/HumanFrameDelay";
import type { HumanPostureAt } from "../../authoring/internal/HumanPostureAt";

/** The action posture, entity readers and reaction delay for one frame. */
export interface IEntityBinding {
  before: HumanFrameBefore | undefined;
  scope: AutoMovieEngineMotionFrame.IScope<HumanPostureAt>;
  delay: HumanFrameDelay;
}
