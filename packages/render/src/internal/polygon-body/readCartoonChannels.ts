import type { AutoMovieFacialControlChannel } from "@automovie/interface";

import type { AutoMovieRenderHumanCartoon } from "../../scene/skeletal/AutoMovieRenderHumanCartoon";
import { CARTOON_ACTION_UNITS } from "./CARTOON_ACTION_UNITS";
import { CARTOON_CHANNEL_UNITS } from "./CARTOON_CHANNEL_UNITS";
import type { ICartoonChannelUnit } from "./ICartoonChannelUnit";

/**
 * Translate resolved facial channel weights into the cartoon's actions.
 *
 * Channels of one action and side add, and the sum stays in [0, 1], as
 * channels that share a shape add on a face. The actions come in drawing order
 * whatever order the weights have.
 */
export function readCartoonChannels(
  weights: ReadonlyMap<AutoMovieFacialControlChannel, number>,
): AutoMovieRenderHumanCartoon.IChannelExpression {
  const sums: Map<
    AutoMovieRenderHumanCartoon.ActionUnit,
    AutoMovieRenderHumanCartoon.IBilateralMouthIntensity
  > = new Map();
  const unsupported: AutoMovieFacialControlChannel[] = [];
  for (const [channel, weight] of weights) {
    if (weight === 0) continue;
    const moved: ICartoonChannelUnit | undefined = CARTOON_CHANNEL_UNITS[channel];
    if (moved === undefined) {
      unsupported.push(channel);
      continue;
    }
    const sum: AutoMovieRenderHumanCartoon.IBilateralMouthIntensity =
      sums.get(moved.unit) ?? { left: 0, right: 0 };
    if (moved.side !== "right") sum.left += moved.sign * weight;
    if (moved.side !== "left") sum.right += moved.sign * weight;
    sums.set(moved.unit, sum);
  }

  const units: AutoMovieRenderHumanCartoon.IUnitIntensity[] = [];
  for (const unit of CARTOON_ACTION_UNITS) {
    const sum: AutoMovieRenderHumanCartoon.IBilateralMouthIntensity | undefined =
      sums.get(unit);
    if (sum === undefined) continue;
    for (const side of ["left", "right"] as const) {
      const intensity: number = Math.min(1, Math.max(0, sum[side]));
      if (intensity > 0) units.push({ unit, side, intensity });
    }
  }
  return { expression: { units }, unsupported };
}
