import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanTrackKeys } from "../../compose/prepared/IHumanTrackKeys";

/*
 * The chest wall's yield at keys.
 */
export interface IHumanCompressionTrackKeys extends IHumanTrackKeys {
  /* The live input that presses; the keys are the yield itself when absent. */
  input?: string;

  /* The bone that carries the pressed site. */
  bone: AutoMovieHumanoidBone;

  /* The pressed site in that bone's frame, metres. */
  point: IAutoMovieVector3;

  /* The inward direction there in that bone's frame, unit length. */
  inward: IAutoMovieVector3;

  /* The yield's keys, or the greatest yield's under an input, metres. */
  depth: readonly AutoMovieEngineMotionKeyCurve.IKey[];
}
