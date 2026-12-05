import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanClearance,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IClimbStairsPrintsPrint } from "./IClimbStairsPrintsPrint";

/**
 * The prepared footprints and the sole geometry they share.
 */
export interface IClimbStairsPrintsPrints {
  /**
   * Each foot's prepared leg placement.
   */
  goals: Record<
    AutoMovieHumanSide,
    (
  posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
  placement: IAutoMovieMotionHumanFoot.IPlacement,
  planted: boolean,
) => IAutoMovieHumanLimbGoal
  >;

  /**
   * Each foot's heel, ball and toe about its ankle: along the flight and in
   * height, metres.
   */
  soles: Record<AutoMovieHumanSide, IAutoMovieMotionHumanClearance.IPoint[]>;

  /**
   * The footprint of a foot on a tread.
   */
  print: Record<AutoMovieHumanSide, (level: number) => IClimbStairsPrintsPrint>;

  /**
   * The least ankle height, metres, at a position along the flight that keeps
   * every sole point of the foot on or above the given surface profile.
   */
  required: Record<
    AutoMovieHumanSide,
    (profile: (z: number) => number) => (z: number) => number
  >;
}
