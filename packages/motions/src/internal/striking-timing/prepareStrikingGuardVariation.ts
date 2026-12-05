import type {
  IAutoMovieMotionHumanSkill,
  IAutoMovieMotionHumanStrikingSkill,
  IAutoMovieRandom,
} from "@automovie/interface";
import { quantity as humanSkillQuantity } from "./human-skill/quantity";

/** Prepare the seeded guard variations using the same authored stream indices. */
export function prepareStrikingGuardVariation(
  skill: IAutoMovieMotionHumanSkill,
): (
  random: IAutoMovieRandom,
  index: number,
) => IAutoMovieMotionHumanStrikingSkill.IGuardDrop {
  const probability: number = humanSkillQuantity(skill, "guard", 0.6, 0.1);
  const low: number = humanSkillQuantity(skill, "guard", 0.08, 0.01);
  const high: number = humanSkillQuantity(skill, "guard", 0.15, 0.03);
  const shortest: number = humanSkillQuantity(skill, "guard", 0.3, 0.08);
  const longest: number = humanSkillQuantity(skill, "guard", 0.6, 0.15);
  return (
    random: IAutoMovieRandom,
    index: number,
  ): IAutoMovieMotionHumanStrikingSkill.IGuardDrop => {
    if (random.float(index) >= probability) return { depth: 0, duration: 0 };
    return {
      depth: low + (high - low) * random.float(index + 1),
      duration: shortest + (longest - shortest) * random.float(index + 2),
    };
  };
}
