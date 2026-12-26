import { AutoMovieGeometryIllinois } from "@automovie/geometry";

import type { ILooseRule } from "./ILooseRule";
import { easePress } from "./easePress";
import { isSoft } from "./isSoft";
import { prepareLayers } from "./prepareLayers";
import { pressMatter } from "./pressMatter";
import { readRunOut } from "./readRunOut";

/**
 * Find the push that parts what overlaps in a small step, with what is left of the depth under that push.
 *
 * Something firm leaves nothing. What gives way keeps the depth at which its push balances the way that this
 * push gives, and as the push rises with the depth there is one such depth.
 *
 * @param firm Metres for each newton that something firm gives behind a measured layer.
 * @param area Square metres over which both lie on each other.
 * @param depth Metres by which they overlap without a push.
 * @param begun Metres by which they did at the begin of the step.
 * @param light Metres by which both part for each newton.
 * @param length Seconds of the step.
 * @returns Newtons.
 */
export function pressDepth(
  rule: ILooseRule,
  firm: number,
  area: number,
  depth: number,
  begun: number,
  light: number,
  length: number,
): number {
  if (!(depth > 0)) return 0;
  if (!isSoft(rule)) return light > 0 ? depth / light : 0;
  const layers: ReturnType<typeof prepareLayers> | undefined = rule.layers.length > 0
    ? prepareLayers(rule.layers)
    : undefined;
  function press(own: number): number {
    const { force, give, first } = pressMatter(
      rule,
      firm,
      { area, part: 1 },
      own,
      layers,
    );
    if (!(force > 0)) return 0;
    const late: number = light > 0
      ? readRunOut(rule, first, own, (length * length) / light, force / own)
      : 0;
    return easePress(
      force,
      1 / give,
      own,
      (own - begun) / length,
      late,
      length,
    ).press;
  }
  if (light === 0) return press(depth);
  // What a depth lacks here changes at least as fast as the depth itself, so it bounds the error of the depth.
  const left: number | null = AutoMovieGeometryIllinois.root(
    (own) => (own > 0 ? press(own) * light : 0) - (depth - own),
    0,
    depth,
    SHARE * depth,
    ROUNDS,
  );
  return (depth - (left ?? depth)) / light;
}

/** Part of itself to which a depth is known. */
const SHARE: number = 1 / 1_048_576;

/** Most readings of the push. A push that rises evenly or bends is found within some ten. */
const ROUNDS: number = 64;
