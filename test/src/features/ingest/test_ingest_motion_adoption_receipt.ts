import { test_ingest_motion_adoption_receipt as verify } from "../../../../packages/ingest/src/model/test_ingest_motion_adoption_receipt.test";

/**
 * Adoption produces a canonical, detached receipt for the selected native or
 * retarget handoff.
 *
 * Scenarios:
 *
 * 1. Both modes retain provenance and map order while nested clinical data and
 *    track samples remain independently mutable.
 * 2. Retarget keeps its declared scale and target. Malformed provenance and an
 *    unbound track refuse adoption.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Adopts the resident fixture through the public owner and mutates the returned handoff and original independently. Calls adoption with a wrong byte count and with an empty mapping to check refusals.
 * @evidence contracts/development/testing.md#independent-expectations The fixture supplies the byte count, ordered map, rig axes and reach range. Retarget use preserves its authored identity and scale.
 * @evidence contracts/development/common.md#meaningful-documentation Identifies the copied records and public refusals.
 */
export function test_ingest_motion_adoption_receipt(): void {
  verify();
}
