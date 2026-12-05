import { test_engine_geometry_parametric_atlas_admission as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_parametric_atlas_admission.test";

/**
 * Canonical atlas planning and chart emission retain independent valid work
 * after failed requests, callbacks and sample validation.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the shared seam, finite conflict, callback-local omission, budget rollback and finite zero-area telemetry.
 * @evidence contracts/development/testing.md#behavioral-verification Exercises actual adjacent affine charts with unequal seam subdivisions, exact directed maps, an out-of-range inverse, a late callback exception under a tight budget and a coincident finite chart.
 * @evidence contracts/development/testing.md#independent-expectations Adjacent charts share the three physical samples of the finer seam, with unit normals derived from different slope vectors. A single 2-by-2 affine plane has nine vertices and eight faces. The zero-area control has eight omitted faces and nine singular samples. A failed chart must consume zero of the healthy chart's available vertices.
 */
export function test_engine_geometry_parametric_atlas_admission(): void {
  verify();
}
