import { test_engine_geometry_signed_area as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_signed_area.test";

/**
 * Planar area retains its magnitude and winding when a ring is translated.
 *
 * Scenarios:
 *
 * 1. Unit squares at the origin and at offsets of 1e8 and 1e12 have area 1 m²
 *    counter-clockwise and -1 m² clockwise. The doubled area is ±2 m².
 * 2. Rings with fewer than three corners and a collinear ring have zero area.
 * 3. A thin rectangle spanning both binary64 extremes has finite area even when
 *    its width alone would overflow.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names winding, translation, degeneration and the finite thin rectangle across extreme coordinates.
 * @evidence contracts/development/testing.md#behavioral-verification Measures ordinary and translated area in both winding orders and queries short, collinear and extreme rings.
 * @evidence contracts/development/testing.md#independent-expectations A unit square encloses one square metre regardless of offset, with sign determined by order. The thin rectangle's signed area is finite even though its width alone overflows.
 */
export function test_engine_geometry_signed_area(): void {
  verify();
}
