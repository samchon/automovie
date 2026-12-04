import { test_engine_geometry_chain_speed_certificate as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_chain_speed_certificate.test";

/**
 * Rounds a composed material-speed certificate toward greater travel.
 *
 * Scenarios:
 *
 * 1. A 1 m/s root and a 0.5 rad/s joint on a 2 m lever give 2 m/s.
 * 2. A joint contribution of half an ULP above 1 rounds up to the next float.
 * 3. An unmatched lever or a negative rate cannot certify speed.
 */
export function test_engine_geometry_chain_speed_certificate(): void {
  verify();
}
