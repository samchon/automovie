import { HumanArmConnect } from "./HumanArmConnect";
import { HUMAN_ARM_CHART_SCALE } from "./HUMAN_ARM_CHART_SCALE";
import { HUMAN_ARM_DIMENSIONS } from "./HUMAN_ARM_DIMENSIONS";
import { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import type { IHumanArmSeedSpace } from "./IHumanArmSeedSpace";

/*
 * The arms' coordinate space of a seed (`HumanArmSeed`): OMPL's bounds of each
 * coordinate the sampling planner draws within, the arms' coordinates split
 * from a concatenation, and a path read at a share of its time coordinate.
 *
 * The arms' coordinates within the space's own bounds, which OMPL's sampler
 * draws uniformly within (`StateSampler::sampleUniform`): the shoulder
 * chart's two within its disc of radius R (`discs`, the box [-R, R] about it
 * its bounding box only); every other free coordinate over its range; every
 * fixed coordinate at its rest value.
 */
export function readHumanArmSeedSpace(
  c: Pick<
    HumanArmTrajectoryModel.IContext,
    "rest" | "back" | "free" | "bounds"
  >,
): IHumanArmSeedSpace {
  const low: number[] = [];
  const high: number[] = [];
  const discs: HumanArmConnect.IDisc[] = [];
  const radii: number[] = c.rest.map((rest: number[], a: number): number =>
    Math.max(
      HUMAN_ARM_CHART_SCALE,
      Math.hypot(rest[0]!, rest[1]!),
      Math.hypot(c.back[a]![0]!, c.back[a]![1]!),
    ),
  );
  c.rest.forEach((rest: number[], a: number): void => {
    const radius: number = radii[a]!;
    if (c.free[a]!.includes(0) && c.free[a]!.includes(1))
      discs.push({
        x: a * HUMAN_ARM_DIMENSIONS,
        y: a * HUMAN_ARM_DIMENSIONS + 1,
        radius,
      });
    rest.forEach((v: number, d: number): void => {
      // A coordinate's hard range, as the context holds it.
      const bound: HumanArmTrajectoryModel.IContext["bounds"][number][number] =
        c.bounds[a]![d] ?? null;
      if (!c.free[a]!.includes(d)) {
        low.push(v);
        high.push(v);
      } else if (d < 2) {
        low.push(-radius);
        high.push(radius);
      } else if (bound !== null) {
        low.push(bound[0]);
        high.push(bound[1]);
      } else {
        low.push(v);
        high.push(v);
      }
    });
  });
  return { low, high, discs };
}
