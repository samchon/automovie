import { test_engine_geometry_curve_length_admission as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_curve_length_admission.test";

/**
 * Strict curve length checks whole panels, increasing representable charts and
 * representable speeds, including the previously sampled endpoints.
 *
 * Unit and zero speed preserve exact length within quadrature rounding. One
 * panel reads both endpoints first and then the original interior nodes in
 * order. Out-of-range panel counts, reversed or overflowing charts, overflowing
 * speed and collapsed charts are diagnosed. A callback's own exception
 * propagates. The legacy cubic path still yields its unit line length.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names strict endpoints and panel count, finite derivative shape, callback exceptions and legacy cubic compatibility.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public strict and cubic length measures, records strict callback parameters and exercises invalid counts, domain and returned derivative values.
 * @evidence contracts/development/testing.md#independent-expectations All Gauss-Legendre panels integrate constant unit speed to their widths. The one-panel schedule uses two endpoints, eight coarse and sixteen fine interior evaluations. At start 1 a single-ulp domain cannot supply all strictly interior quadrature nodes.
 */
export function test_engine_geometry_curve_length_admission(): void {
  verify();
}
