import type { IAutoMovieMotionHumanPreparedPosture } from "@automovie/interface";

import { OPENED_SAMPLE as PREPARE_LAY_PREPARED_POSTURE_OPENED_SAMPLE } from "./OPENED_SAMPLE";

export interface IOpenTrack extends IAutoMovieMotionHumanPreparedPosture {
  [PREPARE_LAY_PREPARED_POSTURE_OPENED_SAMPLE]?: true;
}
