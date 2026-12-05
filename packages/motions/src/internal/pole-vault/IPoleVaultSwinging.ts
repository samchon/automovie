import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import type { AutoMovieEngineMotionPlantedSpring } from "@automovie/engine";

import type { IPoleVaultBend } from "./IPoleVaultBend";

/** The integrated swing and the derived pole, body and grip readers. */
export interface IPoleVaultSwinging {
  /**
   * The point-mass swing on the flexible pole.
   */
  swing: AutoMovieEngineMotionPlantedSpring.ISwing;

  /**
   * The pole's elastica on its hinged chain.
   */
  bend: IPoleVaultBend;

  /**
   * The way the pole's hinges turn, 1 or -1.
   */
  bow: number;

  /**
   * The vaulter's posture at seconds since the take-off.
   */
  swinging: (t: number) => IAutoMovieMotionHumanPosture;

  /**
   * Model offset needed to keep the same wrapped material in a hand.
   */
  prepareSwingGripOffset: (
    side: AutoMovieHumanSide,
  ) => (t: number) => IAutoMovieRigidTransform;
}
