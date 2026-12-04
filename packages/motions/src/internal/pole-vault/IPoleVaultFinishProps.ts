import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGymnasticsTakeoff,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPoleVault,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IWalkPoleFramePole } from "../../compose/locomotion/IWalkPoleFramePole";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import type { AutoMovieEngineMotionPlantedSpring } from "@automovie/engine";
import type { IPoleVaultBend } from "./IPoleVaultBend";

/** Prepared swing and body state retained for the vault release and landing. */
export interface IPoleVaultFinishProps {
  /*
   * The vault's context, whose landing prop is read.
   */
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPoleVault.IParams>;

  /*
   * The vaulter's body.
   */
  body: IAutoMovieMotionHumanBody;

  /*
   * The vault's parameters.
   */
  p: IAutoMovieMotionHumanPoleVault.IParams;

  /*
   * The body's centre-of-mass model.
   */
  model: IAutoMovieResolveCenterOfMass.IModel;

  /*
   * The pole as the top hand holds it.
   */
  held: IAutoMovieMotionHumanHeld.IHeld;

  /*
   * The pole in the hands that hold it.
   */
  pole: IWalkPoleFramePole;

  /*
   * The top hand.
   */
  side: AutoMovieHumanSide;

  /*
   * The planted end, world metres.
   */
  tipAt: IAutoMovieVector3;

  /*
   * The run's unit heading, world.
   */
  ahead: IAutoMovieVector3;

  /*
   * The take-off's instant, seconds.
   */
  off: number;

  /*
   * The vault's take-off.
   */
  takeoff: IAutoMovieMotionHumanGymnasticsTakeoff.ITakeoff;

  /*
   * The reader of the top hand's grip bones.
   */
  readGrip: IHumanPoseBones;

  /*
   * The point-mass swing on the flexible pole.
   */
  swing: AutoMovieEngineMotionPlantedSpring.ISwing;

  /*
   * The pole's elastica on its hinged chain.
   */
  bend: IPoleVaultBend;

  /*
   * The way the pole's hinges turn, 1 or -1.
   */
  bow: number;

  /*
   * The vaulter's posture at seconds since the take-off.
   */
  swinging: (t: number) => IAutoMovieMotionHumanPosture;

  /*
   * The articulated material displacement in each hand's grip frame.
   */
  prepareSwingGripOffset: (
    side: AutoMovieHumanSide,
  ) => (t: number) => IAutoMovieRigidTransform;

  /*
   * The push-off's posture at a second, before the take-off.
   */
  pushing: (
    t: number,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ) => IAutoMovieMotionHumanPosture;
}
