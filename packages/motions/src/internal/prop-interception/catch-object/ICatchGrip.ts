import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanHandTarget } from "../../hand-kinematics/prepareHumanHandTarget";

/**
 * One hand's grip on the ball at a contact angle: the palm's outward direction
 * from the ball's centre, the palm surface's distance from that centre, the
 * target it is placed by, a pocketed catch's correction, and the attitude it
 * meets the ball in.
 */
export interface ICatchGrip {
  outward: IAutoMovieVector3;
  reach: number;
  prepared: ReturnType<typeof prepareHumanHandTarget>;
  pocketOffset: IAutoMovieVector3 | undefined;
  meeting0: IAutoMovieQuaternion;
}
