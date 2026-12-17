import type { PrepareHumanFreeCurveIntervalsSeed as Seed } from "./PrepareHumanFreeCurveIntervalsSeed";
import type { PrepareHumanFreeCurveIntervalsSeeds as Seeds } from "./PrepareHumanFreeCurveIntervalsSeeds";

/**
 * A named limb's seed among a fit's.
 */
export function prepareHumanFreeCurveIntervalsSeedAt(
  limb: string,
): (
  seeds: Seeds,
) => Seed {
  switch (limb) {
    case "leftArm":
      return (seeds: Seeds): Seed => seeds.leftArm;
    case "rightArm":
      return (seeds: Seeds): Seed => seeds.rightArm;
    case "leftLeg":
      return (seeds: Seeds): Seed => seeds.leftLeg;
    default:
      return (seeds: Seeds): Seed => seeds.rightLeg;
  }
}
