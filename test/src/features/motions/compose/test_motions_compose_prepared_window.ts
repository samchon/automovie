import { test_motions_compose_prepared_window as verify } from "../../../../../packages/motions/src/internal/action-preparation/test_motions_compose_prepared_window.test";

/**
 * `windowHumanPart` keeps a part to a window of action seconds.
 *
 * Scenarios, a 4-second motion windowed to seconds 1 to 2:
 *
 * 1. A track over 0 to 3 is clipped to 1 to 2; one over 3 to 4 is dropped.
 * 2. Events at seconds 1.6 and 3.2 keep the first; a cue at 0.5 is dropped.
 * 3. A hold from 0.5 is kept, one from 2.5 dropped.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Windows a typed part and reads each kept list.
 * @evidence contracts/development/testing.md#independent-expectations Kept and clipped seconds are literal.
 */
export function test_motions_compose_prepared_window(): void {
  verify();
}
