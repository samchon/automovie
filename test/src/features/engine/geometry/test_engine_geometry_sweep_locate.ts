import { test_engine_geometry_sweep_locate as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_sweep_locate.test";

/**
 * `locateSweepPoint` inverts a swept surface point to its parameters and
 * offset, and admits only direction-corresponded sweeps.
 *
 * Sweep: a spine from (0,0,0) to (0,2,0) with the normal +Z and two stations of
 * the ellipse of half-widths 2 and 1 (exponents 2).
 *
 * Scenarios:
 *
 * 1. With `correspondence: "parameter"`, a surface point is refused: it cannot be
 *    inverted as a polar direction.
 * 2. With the default direction correspondence, and with it stated, the points at
 *    u in 0, 0.37, 1 and v in 0.13, 0.61 locate back to those u and v within
 *    1e-8 and offset 0.
 * 3. A 0.1 by 0.06 m ellipse up a 0.5 m vertical spine, and an S-bent rising spine
 *    with level stations under the fixed orientation (0.09 / 0.08 by 0.07,
 *    exponents 2.5): points on the surface and 10 mm outside or inside, at five
 *    (u, v), recover u, v and the offset within 1e-6, the planes level though
 *    the spine bends.
 * 4. A point above the straight spine's end takes u = 1; one at the end, u = 1.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names direction-based inversion, explicit and default modes, signed offsets, bent level frames and clamped end queries.
 * @evidence contracts/development/testing.md#behavioral-verification Evaluates real source points on straight and bent sweeps, modifies them by stated offsets and recovers parameters through locateSweepPoint.
 * @evidence contracts/development/testing.md#independent-expectations The authored chart values identify each sample before inversion. Radial displacement fixes the signed offset. A point beyond the last straight station resolves to u = 1.
 */
export function test_engine_geometry_sweep_locate(): void {
  verify();
}
