import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineRomTolerance,
} from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

/**
 * `AutoMovieEngineFilmTolerance` holds the film's decided tolerances, one owner
 * for every law, planner and check, and the engine's skin give is its own.
 *
 * Scenarios:
 *
 * 1. The decided values: a refinement to 1 mm and 0.5 degrees; a contact site to
 *    5 mm and 5 degrees; the body against itself 10 mm; a part into a rigid
 *    object 2 mm; a planted foot's slip 5 mm; a joint centre's jump 5 mm; a
 *    joint's range 1 degree.
 * 2. The skin give the kinematics and the collision check grant
 *    (`AutoMovieEngineKinematics.HUMANOID_SKIN_GIVE`) is the body's own
 *    tolerance, the same number.
 * 3. A refinement resolves finer than every bound it serves: its position under
 *    the rigid, site, slip, jump and self bounds, its angle under the site's
 *    attitude; and the solver's joint resolution
 *    (`AutoMovieEngineRomTolerance`) under the refinement angle.
 */
export function test_engine_constants_film_tolerance(): void {
  const t = AutoMovieEngineFilmTolerance;

  // 1.
  TestValidator.equals(
    "the decided values",
    [
      t.REFINEMENT,
      t.REFINEMENT_ANGLE,
      t.SITE,
      t.SITE_ATTITUDE,
      t.SELF,
      t.RIGID,
      t.SLIP,
      t.JUMP,
      t.RANGE,
    ],
    [0.001, 0.5, 0.005, 5, 0.01, 0.002, 0.005, 0.005, 1],
  );

  // 2.
  TestValidator.equals(
    "the skin give is the body's own tolerance",
    AutoMovieEngineKinematics.HUMANOID_SKIN_GIVE,
    t.SELF,
  );

  // 3.
  TestValidator.predicate(
    "a refinement resolves finer than every bound it serves",
    [t.RIGID, t.SITE, t.SLIP, t.JUMP, t.SELF].every(
      (bound: number): boolean => t.REFINEMENT < bound,
    ) &&
      t.REFINEMENT_ANGLE < t.SITE_ATTITUDE &&
      AutoMovieEngineRomTolerance < t.REFINEMENT_ANGLE,
  );
}
