import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";

import type { IWalkStepFootInherited } from "./IWalkStepFootInherited";

/** One footfall. */
export interface IWalkStepFootStep {
  /**
   * The foot.
   */
  side: AutoMovieHumanSide;

  /**
   * When the heel strikes, seconds.
   */
  heelStrike: number;

  /**
   * When the foot left for this footfall, seconds.
   */
  toeOff: number;

  /**
   * The foot flat on its footprint.
   */
  flat: IAutoMovieMotionHumanFoot.IPlacement;

  /**
   * The footprint's heading, degrees.
   */
  heading: number;

  /**
   * The toe-off pitch of the foot leaving for this footfall, degrees,
   * negative.
   */
  push: number;

  /**
   * Whether the foot travels backward to this footfall: its stances' rockers
   * run in reverse (`walkFootStance`). False when absent.
   */
  backward?: boolean;

  /**
   * The next forefoot or heel plant carried from an outgoing run.
   */
  inherited?: IWalkStepFootInherited;

  /**
   * Whether the footfall is a step turn in place at the arrival: its stance
   * stands flat, with no heel strike or forefoot push, as a turn in place's
   * do. False when absent.
   */
  inPlace?: boolean;
}
