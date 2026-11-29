import { AutoMovieEngineMotionVehicle } from "@automovie/engine";
import type { IAutoMovieMotionVehicle } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/**
 * `AutoMovieEngineMotionVehicle.tow` gives a towed axle's hitch angle after its
 * hitch travels a straight or an arc, as the exact solution of the tractrix
 * equation `dγ/ds = κ − sin γ / d`.
 *
 * Scenarios:
 *
 * 1. On a straight the angle follows the classic tractrix
 *    `tan(γ/2) = tan(γ₀/2) e^(−s/d)`, forward and backing up; a long reverse
 *    runs to the 180° jackknife without overflow.
 * 2. On an arc with `κ d < 1` an axle started at `asin(κ d)` stays there, and
 *    any start settles there, the angle at which the axle runs on the steady
 *    radius `sqrt(R² − d²)`.
 * 3. On every case of `κ d` (below, at and above 1, both signs) a central
 *    difference of the closed form satisfies the differential equation, and
 *    the angle advances with no jump across ±180°.
 * 4. Travelling `s₁` then `s₂` equals travelling `s₁ + s₂` (the flow
 *    property); a mirrored curve and start give the negated angle; scaling the
 *    drawbar and distance by `c` and the curvature by `1 / c` keeps the angle;
 *    repeated calls agree bitwise.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the straight tractrix, the steady arc, the three curvature regimes, continuity through ±180°, and the flow, mirror, scale and determinism properties.
 * @evidence contracts/development/testing.md#behavioral-verification Calls `tow` directly on literal drawbars, curvatures, starts and distances, and on chained, mirrored and scaled variants.
 * @evidence contracts/development/testing.md#independent-expectations The straight case is the textbook tractrix, the steady angle is `asin(κ d)` from the drawbar tangent to the axle's circle, and every regime is checked against the governing equation by a central difference of step 1e-4 m, whose truncation error is far below the 1e-6 bound.
 */
export function test_engine_motion_vehicle_tow(): void {
  const DEG: number = 180 / Math.PI;

  // 1. The straight tractrix.
  for (const [start, distance] of [
    [60, 3],
    [10, -3],
    [-40, 7.5],
  ] as const)
    TestValidator.predicate(
      `straight tractrix from ${start}° over ${distance} m`,
      nclose(
        tow({ drawbar: 2, angle: start, curvature: 0, distance }),
        2 * Math.atan(Math.tan(start / DEG / 2) * Math.exp(-distance / 2)) * DEG,
        1e-12,
      ),
    );
  const jackknife: number = tow({
    drawbar: 2,
    angle: 10,
    curvature: 0,
    distance: -2000,
  });
  TestValidator.predicate(
    "a long reverse jackknifes to 180°",
    nclose(jackknife, 180, 1e-9),
  );

  // 2. The steady arc.
  const steady: number = Math.asin(0.2) * DEG;
  TestValidator.predicate(
    "an axle at the steady angle stays",
    nclose(
      tow({ drawbar: 2, angle: steady, curvature: 0.1, distance: 37 }),
      steady,
      1e-12,
    ),
  );
  for (const start of [-120, -30, 0, 45, 150])
    TestValidator.predicate(
      `an axle started at ${start}° settles on the steady angle`,
      nclose(
        tow({ drawbar: 2, angle: start, curvature: 0.1, distance: 200 }),
        steady,
        1e-9,
      ),
    );

  // 3. The governing equation and continuity in every regime.
  const h: number = 1e-4;
  for (const curvature of [0.1, -0.3, 0.5, -0.5, 0.75, -1.2])
    for (const start of [-150, -20, 0, 35, 170]) {
      let previous: number = start;
      for (let k: number = 1; k <= 120; ++k) {
        const s: number = k * 0.25;
        const props: Omit<IAutoMovieMotionVehicle.ITow, "distance"> = {
          drawbar: 2,
          angle: start,
          curvature,
        };
        const at: number = tow({ ...props, distance: s }) / DEG;
        const rate: number =
          (tow({ ...props, distance: s + h }) -
            tow({ ...props, distance: s - h })) /
          DEG /
          (2 * h);
        if (Math.abs(rate - (curvature - Math.sin(at) / 2)) > 1e-6)
          TestValidator.predicate(
            `equation at κ ${curvature}, start ${start}°, s ${s} m`,
            false,
          );
        if (Math.abs(at * DEG - previous) > 60)
          TestValidator.predicate(
            `continuity at κ ${curvature}, start ${start}°, s ${s} m`,
            false,
          );
        previous = at * DEG;
      }
    }

  // 4. Flow, mirror, scale and determinism.
  for (const curvature of [0.1, 0.5, 0.9])
    for (const start of [-80, 25, 120]) {
      const whole: number = tow({
        drawbar: 2,
        angle: start,
        curvature,
        distance: 5.5,
      });
      const first: number = tow({
        drawbar: 2,
        angle: start,
        curvature,
        distance: 2,
      });
      TestValidator.predicate(
        `flow property at κ ${curvature} from ${start}°`,
        nclose(
          tow({ drawbar: 2, angle: first, curvature, distance: 3.5 }),
          whole,
          1e-9,
        ),
      );
      TestValidator.predicate(
        `mirror at κ ${curvature} from ${start}°`,
        nclose(
          tow({
            drawbar: 2,
            angle: -start,
            curvature: -curvature,
            distance: 5.5,
          }),
          -whole,
          1e-12,
        ),
      );
      TestValidator.predicate(
        `scale at κ ${curvature} from ${start}°`,
        nclose(
          tow({
            drawbar: 6,
            angle: start,
            curvature: curvature / 3,
            distance: 16.5,
          }),
          whole,
          1e-9,
        ),
      );
      TestValidator.predicate(
        `bitwise repeat at κ ${curvature} from ${start}°`,
        tow({ drawbar: 2, angle: start, curvature, distance: 5.5 }) === whole,
      );
    }
}

/*
 * The hitch angle, degrees.
 */
function tow(props: IAutoMovieMotionVehicle.ITow): number {
  return AutoMovieEngineMotionVehicle.tow(props);
}
