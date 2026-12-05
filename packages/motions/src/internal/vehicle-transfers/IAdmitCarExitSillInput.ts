import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTravelCarExit,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IHumanMountFoot } from "../rider-placement/mount-transfers/HumanMount";

/*
 * Companion types of `admitCarExitSill`.
 */
/**
 * The doorway, the feet and the readers a sill admission needs.
 */
export interface IAdmitCarExitSillInput {
  /**
   * Each foot as the seated turn starts.
   */
  starts: Record<AutoMovieHumanSide, IHumanMountFoot>;

  /**
   * The rise's first posture, whose leg goals are the landings.
   */
  landing: IAutoMovieMotionHumanPosture;

  /**
   * The rear opening.
   */
  through: IAutoMovieMotionHumanTravelCarExit.IParams["through"];

  /**
   * The clearance kept from each jamb, metres.
   */
  gap: number;

  /**
   * A point's signed distance out of the opening's plane, metres.
   */
  outward(point: IAutoMovieVector3): number;

  /**
   * A point's signed distance along the opening from its centre, metres.
   */
  along(point: IAutoMovieVector3): number;
}
