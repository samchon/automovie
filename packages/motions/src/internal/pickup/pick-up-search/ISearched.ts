import type {
  IAutoMovieMotionHumanGrasp,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareGraspUse } from "../../grasp/prepareGraspUse";
import type { IStance as IPickUpPostureStance } from "../pick-up-posture/IStance";
import type { prepareSphereGrip } from "../prepareSphereGrip";

/**
 * A grasp chosen from its actual stance and hanging elbow hint.
 */
export interface ISearched {
  /** The spherical contact in the wrist frame, shared by every turn. */
  sphere?: NonNullable<ReturnType<typeof prepareSphereGrip>>;

  /**
   * The grasp the arm reaches best.
   */
  chosen: IAutoMovieMotionHumanGrasp.IReach;

  /**
   * The elbow hint the arm hangs by, world metres.
   */
  bend: IAutoMovieVector3;

  /**
   * The body the arm reaches from.
   */
  stance: IPickUpPostureStance;

  /** Whether the chosen wrist lies within this stance's shoulder reach. */
  withinReach: boolean;

  /** The use reader once a candidate first reached that key. */
  readUse: ReturnType<typeof prepareGraspUse> | undefined;
}
