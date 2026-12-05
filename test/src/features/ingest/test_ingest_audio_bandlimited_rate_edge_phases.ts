import { test_ingest_audio_bandlimited_rate_edge_phases as verify } from "../../../../packages/ingest/src/audio/test_ingest_audio_bandlimited_rate_edge_phases.test";

/**
 * Exact doubling uses both phases at the zero-padded edges of a WAVE source.
 *
 * Scenarios:
 *
 * 1. Equal impulses at the two source ends have equal peak amplitudes at the
 *    corresponding integral output positions.
 * 2. The response is symmetric about the source midpoint, and the final
 *    half-phase sample is the mirror of the first interior half-phase sample.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Specifies the two source impulses, the integral and half-phase positions, and the symmetry checked at the clip boundaries.
 * @evidence contracts/development/testing.md#behavioral-verification Reads 24 kHz WAVE bytes through the public decoder and observes the 48 kHz PCM, including the last zero-padded half-phase position.
 * @evidence contracts/development/testing.md#independent-expectations The symmetric windowed sinc has unit center weight, scaled to 0.9, and equal weights at the two sides of any impulse. The impulses are farther apart than their useful tap ranges.
 */
export function test_ingest_audio_bandlimited_rate_edge_phases(): void {
  verify();
}
