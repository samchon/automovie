import type { ILooseRule } from "./ILooseRule";
import { easePress } from "./easePress";
import { isSoft } from "./isSoft";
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
  function press(own: number): number {
    const { force, give, first } = pressMatter(
      rule,
      firm,
      { area, part: 1 },
      own,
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
  let [low, high]: [number, number] = [0, depth];
  for (let k: number = 0; k < HALVES; ++k) {
    const middle: number = (low + high) / 2;
    if (press(middle) * light > depth - middle) high = middle;
    else low = middle;
  }
  return (depth - (low + high) / 2) / light;
}

/** Halvings after which a depth is known to a millionth of itself. */
const HALVES: number = 20;
