import { AutoMovieEngineMotionFrame } from "@automovie/engine";

import type { HumanFrameBefore } from "../../authoring/internal/HumanFrameBefore";
import type { HumanFrameDelay } from "../../authoring/internal/HumanFrameDelay";
import type { HumanPostureAt } from "../../authoring/internal/HumanPostureAt";

/**
 * Posture and entity reads for a bound frame.
 * The posture callback takes action seconds and the entity scope takes film seconds.
 */
export interface IEntityBinding {
  before: HumanFrameBefore | undefined;
  scope: AutoMovieEngineMotionFrame.IScope<HumanPostureAt>;
  delay: HumanFrameDelay;
}
