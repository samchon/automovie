import type { IAutoMovieMotionHumanExerciseKey } from "@automovie/interface";

import { prepareExerciseKeyFrom } from "../../internal/exercise-keys/prepareExerciseKeyFrom";

/*
 * The handspring's two body-dependent key shapes, shared by its wheel and
 * flight. Their provisional joint angles are the handspring's existing lunge
 * and arched line; unspecified angles belong to the body's standing.
 */
export namespace handspringKeys {
  /*
   * The lunge with the left leg leading, its knee bent, the trailing leg
   * extended and both arms overhead (provisional angles).
   * Parameter key: The body's prepared exercise key reader.
   * Returns: The key.
   */
  export function lunged(
    key: ReturnType<typeof prepareExerciseKeyFrom>,
  ): IAutoMovieMotionHumanExerciseKey.IKey {
    return key(
      { neck: -15 },
      { shoulder: 175, raise: 10, elbow: 0 },
      { hip: 90, knee: 45, ankle: 15 },
      { hip: -15, knee: 0, ankle: -20 },
    );
  }

  /*
   * The arched line, the legs together and arms overhead, used on support and
   * in flight (provisional angles).
   * Parameter key: The body's prepared exercise key reader.
   * Returns: The key.
   */
  export function arched(
    key: ReturnType<typeof prepareExerciseKeyFrom>,
  ): IAutoMovieMotionHumanExerciseKey.IKey {
    return key(
      { spine: [-10, 0, 0], chest: [-10, 0, 0] },
      { hip: -10, knee: 0, ankle: 0, shoulder: 175, raise: 10, elbow: 0 },
    );
  }
}
