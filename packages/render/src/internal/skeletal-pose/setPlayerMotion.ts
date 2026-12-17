import type { IAutoMovieMotion } from "@automovie/interface";

import type { IPlayer } from "./IPlayer";
import { prepareDeferredMotionSampler } from "./prepareDeferredMotionSampler";

/** Swap the clip a player plays, preparing its sampler once. */
export function setPlayerMotion(
  player: IPlayer,
  motion: IAutoMovieMotion,
): void {
  player.sampleMotion = prepareDeferredMotionSampler(motion);
  // A cursor belongs to one clip; the new clip's search starts fresh.
  player.cursor.segment = 0;
}
