import { test_motions_compose_stairs_heel as verify } from "../../../../../packages/motions/src/internal/stair-contact/test_motions_compose_stairs_heel.test";

/**
 * Fit a footprint along the named tread while respecting its two margins.
 *
 * Scenarios:
 *
 * 1. On a 0.25 m tread a sole with 0.125 m length and 0.0625 m clearances just
 *    fits and centres in either direction.
 * 2. A 0.5 m sole overhangs the near edge going up and places its toe just over
 *    the far edge going down. The last landing accepts it beyond its near
 *    margin in either direction.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines foot placement on a finite tread with exact two-margin fit and case-specific overhang.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the footprint helper for two approach directions and both regular and final landing cases.
 * @evidence contracts/development/testing.md#independent-expectations On a 0.25 m tread a 0.125 m sole plus twice 0.0625 m clearance fits exactly at center. An oversized sole chooses the respective edge and can extend on the last landing.
 */
export function test_motions_compose_stairs_heel(): void {
  verify();
}
