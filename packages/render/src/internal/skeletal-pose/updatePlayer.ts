import type {
  IAutoMovieMotionSample,
  IAutoMoviePose,
} from "@automovie/interface";

import type { IPlayer } from "./IPlayer";
import { applySceneExpression } from "./applySceneExpression";

/**
 * Sample a player's clip at local seconds and apply its pose and expression.
 *
 * A bone gaze moves the gaze channels from the expression onto the eye joints
 * before the ROM clamp sees the pose. The target's frame hook then receives the
 * seconds, the time since the previous update (0 at the first, never negative)
 * and the applied pose and expression.
 */
export function updatePlayer(player: IPlayer, t: number): void {
  const deltaSeconds: number =
    player.lastUpdateSeconds === null
      ? 0
      : Math.max(0, t - player.lastUpdateSeconds);
  player.lastUpdateSeconds = t;
  const sample: IAutoMovieMotionSample = player.look(
    player.sampleMotion(t, player.cursor),
  );
  player.lastSample = sample;
  const pose: IAutoMoviePose = player.clamp?.(sample.pose) ?? sample.pose;
  player.place(pose);
  applySceneExpression(player.target, sample.expression);
  player.target.afterAutoMovieFrame?.({
    seconds: t,
    deltaSeconds,
    pose,
    expression: sample.expression,
  });
}
