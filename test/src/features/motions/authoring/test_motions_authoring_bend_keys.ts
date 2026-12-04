import { test_motions_authoring_bend_keys as verify } from "../../../../../packages/motions/src/internal/bend-search/test_motions_authoring_bend_keys.test";

/**
 * A static trunk is bound once for two distinct wrists, and action seconds
 * are admitted before any wrist request is read.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the shared posture stage and key-time admission.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public keyed and live Bend readers on a stored arm and observes their input reads.
 * @evidence contracts/development/testing.md#independent-expectations The one-wrist solve gives the placement and posture-read baseline independently for each wrist; a non-finite or repeated second cannot name a distinct time key.
 */
export function test_motions_authoring_bend_keys(): Promise<void> {
  return verify();
}
