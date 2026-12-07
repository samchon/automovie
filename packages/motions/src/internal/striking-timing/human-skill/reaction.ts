import type {
  IAutoMovieRandom,
  IAutoMovieReactionTimeDistribution,
} from "@automovie/interface";

import { normal as humanSkillNormal } from "./normal";

/**
 * One simple reaction time drawn from an ex-Gaussian, the distribution simple
 * reaction times follow (Hohle 1965): a normal of mean `mu` and standard
 * deviation `sigma` plus an exponential of mean `tau`. The family that reacts
 * gives the three parameters from its own studies (orienting in `look`,
 * combat in `StrikingSkill`, a command's answer in `HumanResponse`) and its
 * own floor or band; this is the one draw.
 * Parameter law: The ex-Gaussian's parameters, seconds.
 * Parameter random: The stream; reads indices `index`, `index + 1` (the normal)
 * and `index + 2` (the exponential).
 * Parameter index: The first index read; 0 when absent.
 * Returns: Seconds, unfloored.
 */
export function reaction(
  law: IAutoMovieReactionTimeDistribution,
  random: IAutoMovieRandom,
  index: number = 0,
): number {
  const exponential: number =
    -law.tau * Math.log(Math.max(1e-12, 1 - random.float(index + 2)));
  return law.mu + law.sigma * humanSkillNormal(random, index) + exponential;
}
