import type {
  IAutoMovieMotionHumanGrasp,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareGraspUse } from "../../grasp/prepareGraspUse";
import { prepareHumanGraspPlacements } from "../../grasp/prepareHumanGraspPlacements";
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

  /** The use reader once a candidate first reached that key. */
  readUse: ReturnType<typeof prepareGraspUse> | undefined;

  /** The wider wrist family once a preceding search needed it. */
  expanded: ReturnType<typeof prepareHumanGraspPlacements> | undefined;
}
