import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

import { resolve as humanSkillResolve } from "../striking-timing/human-skill/resolve";

/**
 * The widest source a slot admits: the same series, at `variation` 1, read by
 * a novice on every axis.
 *
 * Every spread a slot reads narrows from novice to elite
 * (`HUMAN_VARIATION_SPREADS`, `HumanSkill.scatter`), so this source spreads
 * the widest. A slot whose room is bounded shrinks every performer by the one
 * factor that fits this source's truncated spread in the room. Skill and
 * `variation` then keep their stated ratios however tight the room is, which a
 * factor read from each performer's own spread would erase: a novice squeezed
 * to the room while an elite who fits it keeps the whole spread.
 *
 * @param source The action's variation.
 * @returns The widest source.
 */
export function humanVariationWidest(
  source: IAutoMovieMotionHumanVariation.ISource,
): IAutoMovieMotionHumanVariation.ISource {
  return {
    ...source,
    variation: 1,
    skill: humanSkillResolve(
      { type: "level", level: "novice" },
      source.skill.seed,
    ),
  };
}
