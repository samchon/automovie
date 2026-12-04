import { test_sdk_motion_compose as verify } from "../../integration/sdk/test_sdk_motion_compose";

/**
 * An SDK consumer composes shipped motions with the grammar's operators
 * through the package entries alone.
 *
 * Scenarios:
 *
 * 1. The grammar lists the operators as data: sequence, cut, overlay, layer,
 *    parallel, mutual and sync.
 * 2. Two performers face each other 1.3 m apart. `a` stands, is cut at half
 *    its stand (`until`), walks to 0.5 m and stands with palms together laid
 *    over that stand (`over`); `b` stands with its start synced to the third
 *    beat of a 90 bpm score (`sync`); both chains play at once (`with`) and
 *    then play the offer and refusal of a handshake at the same time
 *    (`together`). `a` breathes through the whole film (`layers`). The cut
 *    lasts half a second, `b` starts on the beat, the gesture rides `a`'s last
 *    stand, and the final handshake roles share a start and `ready` cue.
 * 3. Every pose read at 30 fps is the same in forward, reverse and shuffled
 *    order, the shipped verdict report is clean, and the real-time ratio is
 *    printed.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the operators, the actions and their expected placement.
 * @evidence contracts/development/testing.md#behavioral-verification The public chain places a cut, an overlay, a synced stand and two roles. Performance reads expose the realized spans and cue times.
 * @evidence contracts/development/testing.md#independent-expectations Half of a one-second stand is 0.5 s. The third beat starting at zero is two intervals of 60/90 s. The overlay and the paired roles must start on their respective shared boundaries.
 */
export function test_sdk_motion_compose(): void {
  verify();
}
