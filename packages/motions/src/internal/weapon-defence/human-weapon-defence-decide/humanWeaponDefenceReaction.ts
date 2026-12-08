import type {
  IAutoMovieMotionHumanSkill,
  IAutoMovieRandom,
} from "@automovie/interface";

import {
  reaction as humanSkillReaction,
} from "../../striking-timing/human-skill/reaction";
import { humanWeaponDefenceLaw } from "./humanWeaponDefenceLaw";
import { humanWeaponDefenceReactions } from "./humanWeaponDefenceReactions";

/**
 * One simple reaction time, seconds, drawn from the skill's ex-Gaussian and
 * clamped to its 1 to 99 % band, reading the stream's indices `index` to
 * `index + 2`.
 */
export function humanWeaponDefenceReaction(
  skill: IAutoMovieMotionHumanSkill,
  random: IAutoMovieRandom,
  index: number,
): number {
  const draw: number = humanSkillReaction(
    humanWeaponDefenceLaw(skill),
    random,
    index,
  );
  const [low, high] = humanWeaponDefenceReactions(skill);
  return Math.min(high, Math.max(low, draw));
}
