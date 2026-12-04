import { test_ingest_motion_sampler_admission as verify } from "../../../../packages/ingest/src/model/test_ingest_motion_sampler_admission.test";

/**
 * Motion import admits an authored sampler layout and identifies each malformed byte or adoption field.
 *
 * Scenarios:
 * 1. Resident cubic, step and linear samplers decode to their authored times, interpolation and sample payloads.
 * 2. Independent one-field mutations of sampler, provenance and retarget mapping reach their own public refusals.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Inspects actual decoded channels and the diagnostics from direct ingestion calls.
 * @evidence contracts/development/testing.md#independent-expectations The fixture contains two identity rotations, a unit translation and authored cubic tangents.
 * @evidence contracts/development/common.md#meaningful-documentation States the supported interpolation and refusal families.
 */
export function test_ingest_motion_sampler_admission(): void {
  verify();
}
