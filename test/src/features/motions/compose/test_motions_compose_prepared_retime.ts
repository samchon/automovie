import { test_motions_compose_prepared_retime as verify } from "../../../../../packages/motions/src/internal/prepared-motion-travel/test_motions_compose_prepared_retime.test";

/**
 * `retimeHumanCurve` and `retimeHumanPart` move and scale prepared data in
 * time, `t' = offset + scale t`, without a closure.
 *
 * Scenarios:
 *
 * 1. A curve scaled by 2 and moved by 1 reads at `1 + 2t` what it read at `t`.
 * 2. A part's track window, contact, cue, weapon speed and event time follow
 *    the map from a 1-second motion into a 4-second one.
 * 3. A part that launches a prop is refused under a scale, and only moved
 *    under none.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Retimes typed curves and parts and reads every mapped field.
 * @evidence contracts/development/testing.md#independent-expectations Mapped seconds and shares are computed by hand from the affine map.
 */
export function test_motions_compose_prepared_retime(): void {
  verify();
}
