import type {
  IAutoMovieMotionHumanSkill,
  IAutoMovieProficiency,
} from "@automovie/interface";

/**
 * A quantity between its novice and elite values on one axis.
 * Parameter skill: The skill.
 * Parameter axis: The axis that governs the quantity.
 * Parameter novice: The value at 0.
 * Parameter elite: The value at 1.
 * Returns: `lerp(novice, elite, smoothstep(axis))`.
 */
export function quantity(
  skill: IAutoMovieMotionHumanSkill,
  axis: IAutoMovieProficiency.Axis,
  novice: number,
  elite: number,
): number {
  const x: number = skill.axes[axis];
  const s: number = x * x * (3 - 2 * x);
  return novice + (elite - novice) * s;
}
