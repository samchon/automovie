import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * One goal of a limb over the body beneath, in the keys' input's frame.
 */
export interface IHumanBeneathLimbKey {
  /** Whether the hand rests here, passes through or arrives at `velocity`. */
  type: "stop" | "pass" | "velocity";

  /** Action seconds. */
  time: number;

  /** The wrist's or ankle's place, metres. */
  point: IAutoMovieVector3;

  /** The hand's or foot's rotation. */
  rotation: IAutoMovieQuaternion;

  /**
   * The point the elbow or knee bends toward; where the body beneath holds it
   * at the key when absent, so the swivel is the part beneath's.
   */
  bend?: IAutoMovieVector3;

  /** A velocity key's rate arriving, metres per second. */
  velocity?: IAutoMovieVector3;

  /** A velocity key's rate leaving; `velocity` when absent. */
  after?: IAutoMovieVector3;
}
