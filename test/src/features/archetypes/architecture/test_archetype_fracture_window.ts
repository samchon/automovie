import { test_archetype_fracture_window as verify } from "../../../../../packages/archetypes/src/architecture/test_archetype_fracture_window.test";

/**
 * An explicitly calibrated pane leaves its sash while the rails, handle and
 * their genuine hinge or slider continue to work. Unknown failure stays
 * unknown.
 *
 * Scenarios:
 *
 * 1. All three kinds at both dimension endpoints contain four nonoverlapping
 *    authored 80 mm rails around a distinct pane of 1/8 inch thickness.
 * 2. An authored 50 J calibration breaks only the pane at 50 J and not at 49 J;
 *    all parts and mass survive exactly once across the two resulting bodies.
 * 3. Opening the intact sash carries pane and handle by the same rigid motion.
 *    After fracture the remaining rails and handle still open by that motion,
 *    with no bound-part reference to the absent pane; all pieces are admitted.
 * 4. Without calibration even a large hit does not assert a known failure; zero
 *    and negative calibrations are refused.
 * 5. BREAKING remains a converted historical bag-test reference, not a default.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines the three window kinds, size endpoints, authored calibration, pane partition, fracture thresholds and motion before and after fracture.
 * @evidence contracts/development/testing.md#behavioral-verification Builds public windows and exercises their physical admission, break and articulation calls. It checks pane and rail geometry, intact supported motion, shattered pane ownership, continued sash motion and invalid or omitted calibration.
 * @evidence contracts/development/testing.md#independent-expectations Authored 80 mm rails give pane size and centres by partitioning the fixed outer rectangle. A quarter-turn casement moves its centre to (width/2, y, -width/2). Slider movement follows the declared axis and travel. The 50 J budget and zero momentum are explicit fixture inputs.
 */
export function test_archetype_fracture_window(): void {
  verify();
}
