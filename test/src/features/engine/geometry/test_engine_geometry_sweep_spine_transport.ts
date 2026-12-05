import { test_engine_geometry_sweep_spine_transport as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_sweep_spine_transport.test";

/**
 * `transportSweepSpine(count, frames)` compiles a spine into the centripetal
 * Catmull-Rom curve through its points (Yuksel, Schaefer and Keyser 2011),
 * parameterized by chord-length share, and transports its first axis by double
 * reflection (Wang, Juttler, Zheng and Liu 2008); `frameSweepSpine` does the
 * same for an authored spine.
 *
 * Frames are written [origin, first axis, second axis, tangent], the second
 * axis tangent x first.
 *
 * Scenarios:
 *
 * 1. The straight spine (0,0,0), (0,1,0), (0,2,0) with normal (1, 1, 0): length 2,
 *    point at 0.5 (0, 1, 0), tangent (0, 1, 0), first axis (1, 0, 0), second
 *    (0, 0, -1).
 * 2. The bend (0,0,0), (1,1,0), (2,0,0) meets its middle point at u = 0.5 with
 *    tangent (1, 0, 0) there.
 * 3. A planar arc in z = 0 with normal +z keeps its first axis (0, 0, 1) within
 *    1e-9 at 50 points, the frame orthonormal; on a helix the first axis turns
 *    without spin about the tangent (its rate has no second-axis part, within
 *    1e-6).
 * 4. Coinciding points, a reversal, a normal along the first tangent, one point
 *    and a frame read without frames are refused.
 * 5. The authored spine reads the same frames as the transport.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names straight, bent, planar and helical frame readings, source binding and invalid spine controls.
 * @evidence contracts/development/testing.md#behavioral-verification Transports frames along several literal paths and compares their origin, axes and angular rate with the authored-spine reader.
 * @evidence contracts/development/testing.md#independent-expectations Exact collinear points yield chord length 2 and the written axes. Planar transport keeps its normal and frame twist vanishes under the rotation-minimizing rule.
 */
export function test_engine_geometry_sweep_spine_transport(): void {
  verify();
}
