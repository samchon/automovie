import type {
  IAutoMovieJointPose,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareFrameRead } from "../../hand-placement/human-hand/prepareFrameRead";

export interface IPad {
  pad: ReturnType<typeof prepareFrameRead>;
  readPad: ReturnType<typeof preparePoseBones>;
  digits: readonly IAutoMovieJointPose[];
  offset: IAutoMovieVector3;
  normal: IAutoMovieVector3;
}
