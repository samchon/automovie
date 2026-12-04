import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";
import type { IPreparedPostureLaid } from "../IPreparedPostureLaid";

import { OPENED_SAMPLE as PREPARE_LAY_PREPARED_POSTURE_OPENED_SAMPLE } from "./OPENED_SAMPLE";

export interface IPostureWithSample extends IAutoMovieMotionHumanPosture {
  [PREPARE_LAY_PREPARED_POSTURE_OPENED_SAMPLE]?: IPreparedPostureLaid;
}
