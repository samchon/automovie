import type { IAutoMovieProficiency, IAutoMovieMotionHumanSkill } from "@automovie/interface";

import { LEVELS as HUMAN_SKILL_LEVELS } from "./LEVELS";
import { AXES as HUMAN_SKILL_AXES } from "./AXES";

/*
 * A performer's skill as numbers laws read: each proficiency axis resolved to
 * [0, 1], the interpolation every family's quantities use, the seeded draw
 * streams, and the few variability laws that hold across tasks.
 *
 * A quantity is `lerp(novice, elite, smoothstep(axis))`, so skill eases in and
 * out at the ends of the scale. The novice and elite values belong to the
 * action family whose studies measured them (striking speeds and phase
 * durations to the strikes, gait speed and stride variability to locomotion,
 * movement time and scatter to reaching and grasping, reaction times to defence
 * and orienting); a family never inherits another family's numbers, and a
 * family without a located study states provisional values for capture review.
 * Only these hold across tasks and live here:
 *
 * - Timing variability, Wing and Kristofferson's (1973) two-level model `sigma^2
 *   = motor^2 + (CV T)^2` for any timed interval, with a trained CV about half
 *   an untrained one (Grondin and Killeen 2009): CV 7 % and motor SD 25 ms to
 *   CV 2.5 % and 10 ms on the `timing` axis;
 * - Endpoint scatter growing with distance over time, impulse variability
 *   (Schmidt et al. 1979; Harris and Wolpert 1998), `sigma = k D / T` with k
 *   from 0.012 s to 0.004 s on the `path` axis (provisional constants);
 * - Postural sway RMS, a factor of 1.6 to 1.0 on the `balance` axis (experts sway
 *   less, Perrin et al. 2002; factor provisional).
 *
 * Draws come from counter-based streams (`AutoMovieEngineRandom.createRandom`, Philox,
 * Salmon et al. 2011) keyed by the chain seed, the performer, the action, its
 * instance and the channel, so adding or removing one action never changes
 * another's draws. Skill never raises a range of motion.
 */

/**
 * Resolve a proficiency.
 * Parameter proficiency: A level or a value, with optional axis overrides.
 * Parameter seed: The chain seed text.
 * Returns: The skill.
 */
export function resolve(
  proficiency: IAutoMovieProficiency,
  seed: string,
): IAutoMovieMotionHumanSkill {
  const p: number =
    proficiency.level !== undefined
      ? HUMAN_SKILL_LEVELS[proficiency.level]
      : proficiency.p;
  if (p < 0 || p > 1) throw new Error("A proficiency lies in [0, 1]");
  const axes: Record<IAutoMovieProficiency.Axis, number> = {
    timing: p,
    path: p,
    balance: p,
    guard: p,
    power: p,
    speed: p,
    recovery: p,
    reaction: p,
    anticipation: p,
    sequencing: p,
  };
  for (const axis of HUMAN_SKILL_AXES) {
    const value: number | undefined = proficiency.axes?.[axis];
    if (value === undefined) continue;
    if (value < 0 || value > 1)
      throw new Error(`Proficiency axis ${axis} lies in [0, 1]`);
    axes[axis] = value;
  }
  return { p, axes, seed };
}
