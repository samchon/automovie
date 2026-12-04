import { test_engine_physics_wind_force as verify } from "../../../../../packages/engine/src/internal/wind/test_engine_physics_wind_force.test";

/**
 * The air's drag and lift on one surface element follow their closed forms.
 *
 * Scenarios:
 *
 * 1. A still 2 m² plate facing +X in a 10 m/s wind toward −X, drag 1, density
 *    1.2 kg/m³, feels ½ ρ |v|² A = 120 N toward −X and no lift, the flow lying
 *    within 10° of its normal.
 * 2. A one-sided plate in the reverse wind feels nothing; a two-sided one feels
 *    120 N toward +X.
 * 3. A plate facing +Y moving 10 m/s at 60° off its normal through still air,
 *    drag and lift 1, feels drag ½ ρ |v|² A cos 60° = 60 N against its motion
 *    and lift ½ ρ |v|² A sin² 60° = 90 N across it, along (0.5, −0.866): in
 *    all (−6.961524, −107.942286, 0) N.
 * 4. With nonzero lift coefficient, obliquity below 10° produces only drag.
 * 5. A plate moving with the air feels nothing.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public force on one element with either face toward the wind, including zero relative velocity.
 * @evidence contracts/development/testing.md#independent-expectations Uses projected drag and transverse lift at a trigonometric angle, and independently predicts drag alone within the lift cutoff.
 * @evidence contracts/development/common.md#meaningful-documentation Identifies force direction, area, density and the lift threshold.
 */
export function test_engine_physics_wind_force(): void {
  verify();
}
