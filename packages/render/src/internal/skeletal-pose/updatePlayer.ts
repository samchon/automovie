import type { IAutoMovieHumanVisemeWeights } from "@automovie/interface";

import type { IPlayer } from "./IPlayer";

/**
 * Sample a player's clip at local seconds and apply its pose and expression.
 *
 * The target's expression joints add their channels' motions to the sampled
 * pose, then a bone gaze moves the gaze channels from the expression onto the
 * eye joints, both before the ROM clamp sees the pose. While `visemes` speak,
 * they move the target's viseme joints in place of those joints' channels and
 * weigh its viseme targets. `voiceEffort` scales their jaw opening. An omitted
 * argument takes the clip sample's own value. The target's frame hook then
 * receives the seconds, the time since the previous update (0 at the first,
 * never negative) and the applied pose and expression.
 */
export function updatePlayer(
  player: IPlayer,
  t: number,
  visemes?: IAutoMovieHumanVisemeWeights,
  voiceEffort?: number,
): void {
  const deltaSeconds: number =
    player.lastUpdateSeconds === null
      ? 0
      : Math.max(0, t - player.lastUpdateSeconds);
  const sampled: ReturnType<IPlayer["sampleMotion"]> = player.sampleMotion(t);
  const mouth: IAutoMovieHumanVisemeWeights | undefined =
    visemes ?? sampled.visemes;
  const effort: number | undefined = voiceEffort ?? sampled.voiceEffort;
  const sample: ReturnType<IPlayer["play"]> = player.play({
    pose: sampled.pose,
    expression: sampled.expression,
    ...(mouth === undefined ? {} : { visemes: mouth }),
    ...(effort === undefined ? {} : { voiceEffort: effort }),
  });
  player.lastUpdateSeconds = t;
  player.lastExpression = sample.expression;
  player.target.afterAutoMovieFrame?.({
    seconds: t,
    deltaSeconds,
    pose: sample.pose,
    expression: sample.expression,
  });
}
