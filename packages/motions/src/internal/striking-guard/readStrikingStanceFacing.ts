import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { STRIKING_GUARD_COUNTER_TURN } from "./STRIKING_GUARD_COUNTER_TURN";

/** Keep the face aligned against the staged trunk turn within the authored twist limit. */
export function readStrikingStanceFacing(
  joints: IAutoMovieMotionHumanPosture["joints"],
  turned: number,
): IAutoMovieMotionHumanPosture["joints"] {
  const back: number = Math.max(
    -STRIKING_GUARD_COUNTER_TURN,
    Math.min(STRIKING_GUARD_COUNTER_TURN, 0.5 * turned),
  );
  const neck: readonly [number, number, number] = joints.neck ?? [0, 0, 0];
  const head: readonly [number, number, number] = joints.head ?? [0, 0, 0];
  return {
    ...joints,
    neck: [neck[0], neck[1], neck[2] - back],
    head: [head[0], head[1], head[2] - back],
  };
}
