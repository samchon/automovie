import { test_motions_authoring_frame_bar as verify } from "../../../../../packages/motions/src/internal/reference-frames/test_motions_authoring_frame_bar.test";

/**
 * Read a climbing rope by height at its displayed translation.
 *
 * Scenarios:
 * 1. A 4 m vertical bar centred 4 m above the prop's floor carries a grip
 *    at its midpoint and at both ends. The grip faces the entry across it.
 * 2. A level bar admits its own height. The adjacent out-of-span height and a
 *    non-bar target return typed failures.
 *
 */
export function test_motions_authoring_frame_bar(): Promise<void> {
  return verify();
}
