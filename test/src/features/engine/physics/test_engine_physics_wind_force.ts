import { AutoMovieEngineWind } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { vclose } from "../../internal/vclose";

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
  near("head-on", force(FACING_X, STILL, { x: -10, y: 0, z: 0 }, 0, false), {
    x: -120,
    y: 0,
    z: 0,
  });
  near(
    "behind one-sided",
    force(FACING_X, STILL, { x: 10, y: 0, z: 0 }, 0, false),
    { x: 0, y: 0, z: 0 },
  );
  near(
    "behind two-sided",
    force(FACING_X, STILL, { x: 10, y: 0, z: 0 }, 0, true),
    { x: 120, y: 0, z: 0 },
  );
  near(
    "oblique",
    force(
      { x: 0, y: 1, z: 0 },
      { x: 10 * Math.sin(Math.PI / 3), y: 10 * Math.cos(Math.PI / 3), z: 0 },
      { x: 0, y: 0, z: 0 },
      1,
      false,
    ),
    { x: -6.961524227066325, y: -107.94228634059948, z: 0 },
  );
  near(
    "within ten degrees",
    force(FACING_X, { x: 10, y: 1, z: 0 }, STILL, 1, false),
    { x: -120, y: -12, z: 0 },
  );
  near(
    "with the air",
    force(FACING_X, { x: 3, y: 0, z: 0 }, { x: 3, y: 0, z: 0 }, 1, true),
    { x: 0, y: 0, z: 0 },
  );
}

/** A plate's normal along +X. */
const FACING_X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };

/** No velocity. */
const STILL: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

function force(
  normal: IAutoMovieVector3,
  velocity: IAutoMovieVector3,
  air: IAutoMovieVector3,
  lift: number,
  twoSided: boolean,
): IAutoMovieVector3 {
  return AutoMovieEngineWind.force({
    area: 2,
    normal,
    velocity,
    air,
    drag: 1,
    lift,
    twoSided,
    density: 1.2,
  });
}

function near(
  label: string,
  actual: IAutoMovieVector3,
  expected: IAutoMovieVector3,
): void {
  TestValidator.predicate(
    `${label}: ${JSON.stringify(actual)}`,
    vclose(actual, expected, 1e-9),
  );
}
