import type { IPrepareHumanSampledTrajectoryKnot } from "./IPrepareHumanSampledTrajectoryKnot";
import { HUMAN_SAMPLED_GAP } from "./HUMAN_SAMPLED_GAP";
import { prepareHumanKnotTrajectory } from "./prepareHumanKnotTrajectory";
import type { HumanKnot } from "./HumanKnot";
import type { IPrepareHumanKnotTrajectoryTrajectory } from "./IPrepareHumanKnotTrajectoryTrajectory";

/*
 * The trajectory through values already solved at their own seconds, each a
 * physical instant the caller names: a knot nearer than `GAP` to the one
 * before is dropped, and a single knot holds its value.
 * Parameter knots: The knots, their seconds ascending.
 * Returns: The value at a second.
 */
export function joinHumanSampledKnots(
  knots: readonly IPrepareHumanSampledTrajectoryKnot[],
): (seconds: number) => number[] {
  const kept: IPrepareHumanSampledTrajectoryKnot[] = knots.filter(
    (knot: IPrepareHumanSampledTrajectoryKnot, i: number): boolean =>
      i === 0 || knot.seconds - knots[i - 1]!.seconds > HUMAN_SAMPLED_GAP,
  );
  if (kept.length === 1) {
    const held: readonly number[] = kept[0]!.position;
    return (): number[] => [...held];
  }
  const trajectory: IPrepareHumanKnotTrajectoryTrajectory = prepareHumanKnotTrajectory(
    kept.map(
      (knot: IPrepareHumanSampledTrajectoryKnot): HumanKnot.IKnot => ({
        position: [...knot.position],
        dwell: 0,
      }),
    ),
    {
      kind: "fixed",
      times: kept.map((knot: IPrepareHumanSampledTrajectoryKnot): number => knot.seconds),
    },
  );
  return (seconds: number): number[] => trajectory.position(seconds);
}
