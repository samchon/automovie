import { AutoMovieEngineHingedArmSwivel } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * `AutoMovieEngineHingedArmSwivel.nearestAdmissible` takes the admissible
 * swivel nearest a desired one (Tolani, Goswami and Badler 2000), and `soften`
 * pulls a target near full extension in by ozz-animation's `SoftenTarget`.
 *
 * Scenarios:
 *
 * 1. A desired 30 degrees inside the arc 0 to 90 is kept; 120 takes the arc's
 *    near end 90; -170 takes the end 180 of the arc 100 to 180 the short way
 *    round (10 degrees away); no arc refuses with null.
 * 2. Bones of 1 m each and a target 1.9 m from the root with a ratio of 0.9:
 *    da = 1.8, ds = 0.2, alpha = 0.5, so the target moves to 1.8 + 0.2 (1 -
 *    81 / 3.5^4), 1.8920450 m, on the same line; a target at 1.5 m is not
 *    moved.
 */
export function test_engine_kinematics_hinged_arm_swivel_rules(): void {
  // 1.
  TestValidator.predicate(
    "the nearest admissible swivel",
    AutoMovieEngineHingedArmSwivel.nearestAdmissible(30, [
      { from: 0, to: 90 },
    ]) === 30 &&
      AutoMovieEngineHingedArmSwivel.nearestAdmissible(120, [
        { from: 0, to: 90 },
      ]) === 90 &&
      AutoMovieEngineHingedArmSwivel.nearestAdmissible(-170, [
        { from: 0, to: 90 },
        { from: 100, to: 180 },
      ]) === 180 &&
      AutoMovieEngineHingedArmSwivel.nearestAdmissible(0, []) === null,
  );

  // 2.
  const root: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const softened: IAutoMovieVector3 = AutoMovieEngineHingedArmSwivel.soften(
    root,
    { x: 0, y: 0, z: 1.9 },
    1,
    1,
    0.9,
  );
  const expected: number = 1.8 + 0.2 * (1 - 81 / 3.5 ** 4);
  const near: IAutoMovieVector3 = AutoMovieEngineHingedArmSwivel.soften(
    root,
    { x: 0, y: 1.5, z: 0 },
    1,
    1,
    0.9,
  );
  TestValidator.predicate(
    "a far target is softened along its line and a near one kept",
    Math.abs(softened.z - expected) <= 1e-12 &&
      Math.abs(expected - 1.892045) <= 1e-7 &&
      softened.x === 0 &&
      softened.y === 0 &&
      near.y === 1.5,
  );
}
