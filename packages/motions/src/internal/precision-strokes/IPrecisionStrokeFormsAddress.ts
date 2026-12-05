import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHeld,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * What an address is read from.
 */
export interface IPrecisionStrokeFormsAddress {
  /**
   * The striker's body.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The row played.
   */
  row: string;

  /**
   * The striking hand.
   */
  side: AutoMovieHumanSide;

  /**
   * The striker's facing, degrees about +Y; the family's stance the caller
   * chooses.
   */
  yaw: number;

  /**
   * The ball's centre at impact, world metres.
   */
  ball: IAutoMovieVector3;

  /**
   * The ball's radius, metres.
   */
  radius: number;

  /**
   * Where the shot goes, world metres.
   */
  toward: IAutoMovieVector3;

  /**
   * The implement in the striking hand's grip frame, as the hand will hold it
   * (`motionHumanHeld.grasped`); none for a bare hand.
   */
  held?: IAutoMovieMotionHumanHeld.IHeld;
}
