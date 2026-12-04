import { test_engine_geometry_normalize_surface_frame as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_normalize_surface_frame.test";

/**
 * `normalizeSurfaceFrame` turns an (origin, forward, normal) request into the
 * normal-priority orthonormal basis: the normal kept, the forward projected off
 * it, never scaled.
 *
 * Fixture: origin (3, -2, 5), forward (4, 6, 8) and normal (0, 3, 4): the
 * normal is (0, 0.6, 0.8), the forward projected and normalized (1, 0, 0) is x,
 * and y = normal x x is (0, 0.8, -0.6).
 *
 * Scenarios:
 *
 * 1. The basis is the origin, x (1,0,0), y (0,0.8,-0.6) and normal (0,0.6,0.8),
 *    the same for directions scaled by 1e-300, 1 and 1e300.
 * 2. The reversed normal flips y and the normal and keeps x.
 * 3. A tiny or subnormal +x component with forward z = 1 still gives x = +x and y
 *    = +y against the normal +z.
 * 4. A zero forward or normal, and a forward parallel or antiparallel to the
 *    normal, are refused.
 * 5. Editing a result touches no caller record; later edits of the request are
 *    read by the next call (origin y 7, forward x -4: x = -x, y = (0, -0.8,
 *    0.6)) without changing an earlier result.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the normal-priority basis, signed and subnormal directions, owned vectors and refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Constructs frames from scaled and reversed inputs and compares their axes, isolation after edits and dependent directions.
 * @evidence contracts/development/testing.md#independent-expectations The supplied normal normalizes to (0,0.6,0.8). Subtracting its forward component leaves +x. The normal cross +x gives (0,0.8,−0.6).
 */
export function test_engine_geometry_normalize_surface_frame(): void {
  verify();
}
