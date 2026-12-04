import { HUMAN_SAMPLED_GAP } from "../../posture/internal/HUMAN_SAMPLED_GAP";
import type { IHumanKnot } from "./IHumanKnot";
import type { IPrepareHumanKnotTrajectoryTrajectory } from "./IPrepareHumanKnotTrajectoryTrajectory";
import type { IPrepareHumanSampledTrajectoryKnot } from "./IPrepareHumanSampledTrajectoryKnot";
import { prepareHumanKnotTrajectory } from "./prepareHumanKnotTrajectory";

/*
 * The trajectory through values already solved at their own seconds, each a
 * physical instant the caller names: a knot nearer than `GAP` to the one
 * before is dropped, and a single knot holds its value.
 * Parameter knots: The knots, their seconds ascending.
 * Returns: The value at a second.
 */
export function joinHumanSampledKnots(
  knots: readonly IPrepareHumanSampledTrajectoryKnot[],
): (t: number) => number[] {
  const kept: IPrepareHumanSampledTrajectoryKnot[] = knots.filter(
    (knot: IPrepareHumanSampledTrajectoryKnot, i: number): boolean =>
      i === 0 || knot.time - knots[i - 1]!.time > HUMAN_SAMPLED_GAP,
  );
  if (kept.length === 1) {
    const held: readonly number[] = kept[0]!.position;
    return (): number[] => [...held];
  }
  const trajectory: IPrepareHumanKnotTrajectoryTrajectory = prepareHumanKnotTrajectory(
    kept.map(
      (knot: IPrepareHumanSampledTrajectoryKnot): IHumanKnot => ({
        position: [...knot.position],
        dwell: 0,
      }),
    ),
    {
      kind: "fixed",
      times: kept.map(
        (knot: IPrepareHumanSampledTrajectoryKnot): number => knot.time,
      ),
    },
  );
  return (t: number): number[] => trajectory.position(t);
}
