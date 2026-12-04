import { test_engine_motion_chain_wave_envelope as verify } from "../../../../../packages/engine/src/motion/test_engine_motion_chain_wave_envelope.test";

/**
 * Pin the transverse envelope and phase travel along unequal links.
 *
 * Scenarios:
 *
 * 1. A 2 Hz, 4 m wave carries its crest to each leading point at 8 m/s.
 * 2. The terminal crest changes the last link's chord length.
 * 3. The prepared readers reuse the envelope measured at all endpoints.
 *
 */
export function test_engine_motion_chain_wave_envelope(): void {
  verify();
}
