import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";

import type { IHumanTrackKeys } from "../../compose/prepared/IHumanTrackKeys";

/*
 * The body's place and rotation at keys.
 */
export interface IHumanRootTrackKeys extends IHumanTrackKeys {
  /* The live input whose frame the keys are in; the world when absent. */
  input?: string;

  /* Whether they place the body or move it from beneath; placed when absent. */
  blend?: "replace" | "add";

  /* The place's keys, metres. */
  position: readonly AutoMovieEngineMotionKeyCurve.IVectorKey[];

  /* The rotation's keys. */
  rotation: readonly AutoMovieEngineMotionKeyCurve.IRotationKey[];
}
