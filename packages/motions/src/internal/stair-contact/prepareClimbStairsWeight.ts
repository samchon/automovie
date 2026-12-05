import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";

import type { IClimbStairsPrintsMove } from "./IClimbStairsPrintsMove";

/**
 * The fraction of body weight the right foot bears along the stair clock. A
 * single support bears all the weight. During double support the performer
 * transfers it between the two feet, entering and leaving in a balanced stand.
 * Parameter moves: The steps in event order.
 * Parameter duration: The climb's seconds.
 * Returns: Right-foot load from zero to one at a local action second.
 */
export function prepareClimbStairsWeight(
  moves: readonly IClimbStairsPrintsMove[],
  duration: number,
): (t: number) => number {
  const { share: ease } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const knots: IKnot[] = [
    { time: 0, right: 0.5 },
    ...moves.flatMap(
      ({ side, start, end }: IClimbStairsPrintsMove): IKnot[] => {
        const right: number = side === "left" ? 1 : 0;
        return [
          { time: start, right },
          { time: end, right },
        ];
      },
    ),
    { time: duration, right: 0.5 },
  ];
  const segments: readonly ((t: number) => number)[] = knots
    .slice(1)
    .map((to: IKnot, index: number): ((t: number) => number) =>
      prepareSegment(knots[index]!, to, ease),
    );
  const find: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareSegment(
      knots.length,
      (index: number): number => knots[index]!.time,
      "next",
    );
  return (t: number): number => segments[find(t)]!(t);
}

/**
 * The load from one support boundary to the next.
 */
function prepareSegment(
  from: IKnot,
  to: IKnot,
  ease: (u: number) => number,
): (t: number) => number {
  if (from.right === to.right) return (): number => from.right;
  const span: number = to.time - from.time;
  const change: number = to.right - from.right;
  return (t: number): number =>
    from.right + change * ease((t - from.time) / span);
}

/**
 * One support boundary in local seconds with a dimensionless right-foot weight
 * share.
 */
interface IKnot {
  time: number;
  right: number;
}
