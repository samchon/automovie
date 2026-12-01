import type { IPreparedPostureSolver } from "./IPreparedPostureSolver";
import { replantPreparedPosture } from "./replantPreparedPosture";
import { solvePreparedPosture } from "./solvePreparedPosture";

/*
 * How a preparation reads an act whose fits are not prepared yet: its goals are
 * solved at the second read. A display never reads so.
 */
export const PREPARED_POSTURE_SOLVER: IPreparedPostureSolver = {
  close: solvePreparedPosture,
  plant: replantPreparedPosture,
};
