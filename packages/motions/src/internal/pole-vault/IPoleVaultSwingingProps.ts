import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGymnasticsTakeoff,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPoleVault,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IWalkPoleFramePole } from "../../compose/locomotion/IWalkPoleFramePole";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";

/** Prepared take-off, grip and body inputs to the supported vault swing. */
export interface IPoleVaultSwingingProps {
  /*
   * The vaulter's body.
   */
  body: IAutoMovieMotionHumanBody;

  /*
   * The vault's parameters.
   */
  p: IAutoMovieMotionHumanPoleVault.IParams;

  /*
   * The pole as the top hand holds it.
   */
  held: IAutoMovieMotionHumanHeld.IHeld;

  /*
   * The pole in the hands that hold it.
   */
  pole: IWalkPoleFramePole;

  /*
   * The prop adapter that also displays the articulated material.
   */
  prop: IAutoMovieMotionHumanProp;

  /*
   * The top hand.
   */
  side: AutoMovieHumanSide;

  /*
   * The plant's posture as solved.
   */
  from: IAutoMovieMotionHumanPosture;

  /*
   * The planted end, world metres.
   */
  tipAt: IAutoMovieVector3;

  /*
   * The top hand's grip at the plant, world metres.
   */
  gripAt: IAutoMovieVector3;

  /*
   * The run's unit heading, world.
   */
  ahead: IAutoMovieVector3;

  /*
   * The run's speed, m/s.
   */
  speed: number;

  /*
   * The vault's take-off.
   */
  takeoff: IAutoMovieMotionHumanGymnasticsTakeoff.ITakeoff;

  /*
   * The reader of the top hand's grip bones.
   */
  readGrip: IHumanPoseBones;
}
