import type { IAutoMovieMotion } from "@automovie/interface";

import type { IPlayer } from "./IPlayer";
import { prepareDeferredMotionSampler } from "./prepareDeferredMotionSampler";

/** Swap the clip a player plays, preparing its sampler once. */
export function setPlayerMotion(
  player: IPlayer,
  motion: IAutoMovieMotion,
): void {
  player.sampleMotion = prepareDeferredMotionSampler(motion);
}
