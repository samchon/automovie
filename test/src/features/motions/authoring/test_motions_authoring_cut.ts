import { test_motions_authoring_cut as verify } from "../../../../../packages/motions/src/authoring/test_motions_authoring_cut.test";

/**
 * A law's cut table: each row is the interrupt row the vocabulary reads,
 * grouped by its target, and the table refuses a target cut over overlapping
 * windows or a row outside its action.
 *
 * Scenarios:
 *
 * 1. A row into `walk` from share 0.6 to 1, inertialized with a 0.15 s blend
 *    and entered at 0, becomes the same row without its target.
 * 2. A table of that row, an `any` row named by events (`release` to `end`)
 *    and an abutting `walk` row (0.2 to 0.6) groups them by target in order.
 * 3. Two `walk` rows over 0.2 to 0.7 and 0.6 to 1 are refused as `cut` on
 *    `rows[1]`; two `any` rows naming the same events are refused alike.
 * 4. A window share of 1.2 is refused on `window.end`, a window closing
 *    before it opens on `window.end`, an entry of -0.1 on `entry` and a
 *    negative blend on `blend`.
 * 5. A named row (`fromStroke`, `deliberate`, kind and entry left out) is the
 *    inertialized row from the `stroke` instant to the end, entered at 0, its
 *    blend the `cut.deliberate` default; each named window opens where its
 *    name says and every named blend is its default's seconds, slowest last.
 *
 * Determinism: rows are declarations; no seed or skill is read.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the row, the grouping, the overlap rule and each refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Builds rows and tables and reads their output and refusals.
 * @evidence contracts/development/testing.md#independent-expectations The expected rows are the inputs without their targets; the overlaps are decided by hand from the windows.
 */
export function test_motions_authoring_cut(): void {
  verify();
}
