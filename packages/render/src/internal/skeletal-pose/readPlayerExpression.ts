import type { IAutoMovieExpression } from "@automovie/interface";

import type { IPlayer } from "./IPlayer";

/** The facial expression a player last sampled, or null before its first update. */
export function readPlayerExpression(
  player: IPlayer,
): IAutoMovieExpression | null {
  return player.lastSample?.expression ?? null;
}
