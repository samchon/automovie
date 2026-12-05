import { test_engine_geometry_sweep_transition as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_sweep_transition.test";

/**
 * `layoutSurfaceTransition` changes a sweep's column count with quads only, and
 * the sampled cage (`sampleSurfaceNetwork`) and tier map (`mapSurfaceTier`)
 * keep it a closed manifold that holds its cylinder.
 *
 * Fixture: the straight tube going from 8 to 16 columns and from 16 to 12
 * (`sweepTransitionTube`); bounds by tier, radial deviation over the radius and
 * normal angle from the radial direction in degrees: lowest 0.07 and 20, low
 * and medium 0.012 and 5, high 0.003 and 2.5.
 *
 * Scenarios:
 *
 * 1. At the medium tier the only extraordinary vertices are two valence-three
 *    poles per block (2 (4 + 2)), four valence-six corners beside the 8-to-16
 *    band and four valence-five corners beside the 16-to-12 band; the only
 *    boundary is the two end rings, 8 + 12 edges, every other edge two-faced.
 * 2. A band's layout mirrored in s is itself, for 8 to 16 and 16 to 12.
 * 3. Points on band faces map medium to low and back to their own face within
 *    1e-12.
 * 4. Subdivided twice, the tube stays within each tier's bounds.
 * 5. An odd difference, more than a doubling and zero rows are refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names quads and extraordinary vertices, reflected layouts, tier round trips, cylinder tolerances and invalid transitions.
 * @evidence contracts/development/testing.md#behavioral-verification Lays out count changes, samples and subdivides the actual tube, transports face coordinates and checks cage incidence and geometry at each tier.
 * @evidence contracts/development/testing.md#independent-expectations The two authored bands imply their specific valence and end-ring counts. A fixed cylinder supplies independent radial and normal error bounds.
 */
export function test_engine_geometry_sweep_transition(): void {
  verify();
}
