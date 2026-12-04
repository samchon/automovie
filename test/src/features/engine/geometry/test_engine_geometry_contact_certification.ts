import { test_engine_geometry_contact_certification as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_contact_certification.test";

/**
 * Certifies sphere clearance only over the common path coverage.
 *
 * Scenarios:
 *
 * 1. Unequal spheres with a rotated local centre touch at the terminal
 *    boundary of their common coverage.
 * 2. A query beyond that coverage retains an unresolved suffix.
 * 3. Coincident centres certify overlap with an undefined support direction.
 */
export function test_engine_geometry_contact_certification(): void {
  verify();
}
