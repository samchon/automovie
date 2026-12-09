import type { IAutoMovieMotionHumanExercise } from "@automovie/interface";

import type { IStandingExerciseTempo } from "./IStandingExerciseTempo";

/**
 * Each standing exercise's default spans and top pause, seconds.
 *
 * - `squat` and `lunge`: the common 2-0-1 tempo with 0.3 s on top
 *   (provisional, ACSM's Guidelines, 11th ed.).
 * - `highKnees`: 0.35 s up and 0.35 s down with no pause, a knee about every
 *   0.7 s (provisional; the gallery's warm-up drills keep this pace).
 * - `jumpingJack`: each jump's flight 0.18 s, the flight of the contract's
 *   4 cm hop, `2 sqrt(2 h / g)` with `h` 0.04 m and `g` 9.81 m/s², then
 *   0.3 s on the floor apart and 0.3 s together: about a jack a second.
 */
export const STANDING_EXERCISE_TEMPI: Readonly<
  Record<IAutoMovieMotionHumanExercise.Kind, IStandingExerciseTempo>
> = {
  squat: {
    tempo: { eccentricDuration: 2, bottomPauseDuration: 0, concentricDuration: 1 },
    top: 0.3,
  },
  lunge: {
    tempo: { eccentricDuration: 2, bottomPauseDuration: 0, concentricDuration: 1 },
    top: 0.3,
  },
  highKnees: {
    tempo: { eccentricDuration: 0.35, bottomPauseDuration: 0, concentricDuration: 0.35 },
    top: 0,
  },
  jumpingJack: {
    tempo: { eccentricDuration: 0.18, bottomPauseDuration: 0.3, concentricDuration: 0.18 },
    top: 0.3,
  },
};
