import type {
  IAutoMovieMotionHumanGrasp,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareGraspUse } from "../../grasp/prepareGraspUse";
import type { IStance as IPickUpPostureStance } from "../pick-up-posture/IStance";

/**
 * A grasp chosen from its actual stance and hanging elbow hint.
 */
export interface ISearched {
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
