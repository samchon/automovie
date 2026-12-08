import type { IAutoMovieMotionHumanExerciseKey } from "@automovie/interface";

import { prepareExerciseKeyFrom } from "../../exercise-keys/prepareExerciseKeyFrom";

/**
 * A backstroke key: one arm's shoulder flexion and abduction, the other's,
 * and which leg is up.
 */
export function back(
  key: ReturnType<typeof prepareExerciseKeyFrom>,
  right: readonly [number, number],
  left: readonly [number, number],
  kick: number,
): IAutoMovieMotionHumanExerciseKey.IKey {
  return key(
    { pitch: -90, neck: 10 },
    { ankle: -40, elbow: 5 },
    { shoulder: left[0], raise: left[1], hip: 10 * kick, knee: 10 },
    { shoulder: right[0], raise: right[1], hip: -10 * kick, knee: 10 },
  );
}
