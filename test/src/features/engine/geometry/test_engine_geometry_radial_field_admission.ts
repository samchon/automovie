import { test_engine_geometry_radial_field_admission as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_radial_field_admission.test";

/**
 * A compact radial field integrates the declared polynomial and physical
 * gradient over its footprint.
 *
 * Centred squares exercise both polynomial degrees and duplicate and distant
 * site ownership. A half disk keeps the same normalized integral and gradient
 * at ordinary, tiny and huge unit scales. A nonpositive radius, an
 * unrepresentable squared radius and overflowing partition arithmetic throw.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the two powers, symmetric and clipped support, scale controls and domain and arithmetic refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Calls public Geometry.integrateRadialField with typed sites and polygons. Reads the integral, physical gradient and area in each scale and checks explicit invalid-input diagnoses.
 * @evidence contracts/development/testing.md#independent-expectations Centred unit-square moments of squared distance are 1/6, 7/180 and 3/280, giving 127/180 and 509/840 for powers 2 and 3. A unit half disk has integral pi/6 and physical X gradient -16/15 from the straight diameter. Scaling by a radius multiplies these by squared and linear factors respectively.
 */
export function test_engine_geometry_radial_field_admission(): void {
  verify();
}
