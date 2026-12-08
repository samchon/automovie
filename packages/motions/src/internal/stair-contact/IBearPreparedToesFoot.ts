import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
} from "@automovie/interface";

import type { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";

/**
 * A foot whose toe carries its own socket.
 */
export interface IBearPreparedToesFoot {
  /** The side. */
  side: AutoMovieHumanSide;

  /** Its leg. */
  leg: "leftLeg" | "rightLeg";

  /** Its toes' bone. */
  toes: Extract<AutoMovieHumanoidBone, "leftToes" | "rightToes">;

  /** Where its toe's socket lies, at the toes' flexion. */
  offset: ReturnType<typeof prepareHumanFootOffset>;
}
