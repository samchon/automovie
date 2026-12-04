import { test_engine_motion_orbit as verify } from "../../../../../packages/engine/src/internal/orbit/test_engine_motion_orbit.test";

/**
 * `AutoMovieEngineMotionOrbit.prepare` places a craft on a two-body conic by
 * Kepler's equation, and `prepareElements` reads the conic back from a state.
 *
 * Scenarios:
 *
 * 1. A circular low orbit (a = 6,778 km about the Earth, μ = 3.986004418e14)
 *    keeps its radius at every second, and its period is `2π sqrt(a³ / μ)`,
 *    after which it returns to its start.
 * 2. An ellipse (e = 0.3, i = 40°) is at `a (1 − e)` at its `periapsis1`
 *    instant and at `a (1 + e)` at `apoapsis1`, half a period later; at any
 *    second its speed obeys vis-viva, `v² = μ (2 / r − 1 / a)`, its true
 *    anomaly's mean anomaly grows as `n t`, its frame's +Z lies along the
 *    velocity and its acceleration is `−μ r / r³`.
 * 3. A hyperbola (a = −10,000 km, e = 1.5) approaching from ν = −60° passes
 *    its periapsis `a (1 − e)` at `periapsis1` and obeys vis-viva.
 * 4. `prepareElements` returns the ellipse's and the hyperbola's elements from a
 *    state they reach, and refuses an exact escape on `velocity`.
 * 5. An eccentricity of 1 or below 0, a semi-major axis of the wrong sign and
 *    a hyperbola's anomaly past its asymptote are refused on their axes.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Prepares orbits through the public owner and reads radius, period, apsides, speed, frame and acceleration; a wrong anomaly solve, rotation, rate or apsis time is caught.
 * @evidence contracts/development/testing.md#independent-expectations Radius, period, apsides and vis-viva are textbook two-body identities; the anomaly check recomputes Kepler's equation from the sampled point.
 * @evidence contracts/development/common.md#meaningful-documentation Names the orbits, the identities and the refusals checked.
 */
export function test_engine_motion_orbit(): void {
  verify();
}
