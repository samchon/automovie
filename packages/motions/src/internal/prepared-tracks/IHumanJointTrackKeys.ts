import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { IHumanTrackKeys } from "../../compose/prepared/IHumanTrackKeys";

/*
 * A joint's angles at keys.
 */
export interface IHumanJointTrackKeys extends IHumanTrackKeys {
  /* The joint. */
  bone: AutoMovieHumanoidBone;

  /* Flexion, abduction and twist keys, degrees, as `x`, `y` and `z`. */
  angles: readonly AutoMovieEngineMotionKeyCurve.IVectorKey[];

  /* Whether they replace the angles beneath or add to them. */
  blend: "replace" | "add";
}
