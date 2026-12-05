import type { IAutoMovieMotionHumanExerciseKey } from "@automovie/interface";

import { prepareExerciseKeyBlend } from "../exercise-keys/prepareExerciseKeyBlend";

/**
 * Prepare one key interpolation per distinct endpoint pair in a workout.
 * Repetitions retain their own spans and clock; repeated authored key pairs
 * share only their ordered joint union and endpoint values.
 * Parameter spans: Ordered intervals whose endpoint keys stay unchanged.
 * Returns: The same ordered interval readers, each yielding fresh key output.
 */
export function prepareWorkoutBlends(
  spans: readonly IPair[],
): ReturnType<typeof prepareExerciseKeyBlend>[] {
  type Key = IAutoMovieMotionHumanExerciseKey.IKey;
  type Blend = ReturnType<typeof prepareExerciseKeyBlend>;
  const byStart: Map<Key, Map<Key, Blend>> = new Map();
  return spans.map(({ a, b }: IPair): Blend => {
    let byEnd: Map<Key, Blend> | undefined = byStart.get(a);
    if (byEnd === undefined) {
      byEnd = new Map();
      byStart.set(a, byEnd);
    }
    const kept: Blend | undefined = byEnd.get(b);
    if (kept !== undefined) return kept;
    const blend: Blend = prepareExerciseKeyBlend(a, b);
    byEnd.set(b, blend);
    return blend;
  });
}

/**
 * One existing workout interval's immutable authored endpoint keys.
 */
interface IPair {
  /**
   * The interval's starting key.
   */
  a: IAutoMovieMotionHumanExerciseKey.IKey;

  /**
   * The interval's destination key.
   */
  b: IAutoMovieMotionHumanExerciseKey.IKey;
}
