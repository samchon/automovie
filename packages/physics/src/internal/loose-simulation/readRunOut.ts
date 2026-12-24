import type { ILooseRule } from "./ILooseRule";
import { isEased } from "./isEased";

/**
 * Read in which time the compression of a touch runs out when nothing presses it any more.
 *
 * It is what the materials tell, each for its share of the depth. Where one of them does not tell
 * it, or somebody stated with which share of its speed the pair parts, the time follows from
 * that share.
 *
 * @param first Metres by which the first side gives way.
 * @param depth Metres of both sides together, above 0.
 * @param mass Kilograms that the touch has to stop.
 * @param stiffness Newtons over metres of the whole touch.
 * @returns Seconds.
 */
export function readRunOut(
  { sides, ratio }: Pick<ILooseRule, "sides" | "ratio">,
  first: number,
  depth: number,
  mass: number,
  stiffness: number,
): number {
  if (isEased(sides, first, depth))
    return (first * (sides[0].damping ??
    0) +
    (depth -
    first) * (sides[1].damping ??
    0)) /
    depth;
  return stiffness > 0 ? 2 * ratio * Math.sqrt(mass / stiffness) : 0;
}
