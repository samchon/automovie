import type { IPrepareHumanKnotTrajectoryTrajectory } from "./IPrepareHumanKnotTrajectoryTrajectory";
import { PREPARE_HUMAN_SEEDED_KNOTS_NODES as NODES } from "./PREPARE_HUMAN_SEEDED_KNOTS_NODES";
import { PREPARE_HUMAN_SEEDED_KNOTS_WEIGHTS as WEIGHTS } from "./PREPARE_HUMAN_SEEDED_KNOTS_WEIGHTS";

/**
 * The trajectory's integral over [a, b], per component.
 */
export function prepareHumanSeededKnotsGauss(
  trajectory: IPrepareHumanKnotTrajectoryTrajectory,
  a: number,
  b: number,
): number[] {
  const half: number = (b - a) / 2;
  const centre: number = (a + b) / 2;
  const at: (readonly number[])[] = NODES.map(
    (node: number): readonly number[] =>
      trajectory.position(centre + half * node),
  );
  return at[0]!.map((_: number, c: number): number =>
    at.reduce(
      (sum: number, p: readonly number[], k: number): number =>
        sum + WEIGHTS[k]! * half * p[c]!,
      0,
    ),
  );
}
