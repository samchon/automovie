import { test_viewer_inspector_reduce_state as verify } from "../../../../../packages/viewer/src/inspector/test_viewer_inspector_reduce_state.test";

/**
 * `AutoMovieViewerInspector.reduceState` applies one inspector edit to the
 * request's address keys and reads the result back; an edit the reader refuses
 * keeps the previous request and records the refusal.
 *
 * Each expectation is the address text the edit should leave, read through the
 * same address reader.
 *
 * Scenarios, from "parts=a&from=1&to=2&rate=10&passes=depth":
 *
 * 1. Selecting b appends it; selecting a again keeps one; deselecting a drops it;
 *    hiding and labelling write their own lists; marks likewise.
 * 2. A colour writes `pattern=hex`, replacing the pattern's earlier colour; a null
 *    colour clears it.
 * 3. A shade replaces the passes; switches write 1 and 0; a view sets views.
 * 4. A time drops the even sampling for `at`; a locate also sets the labels.
 * 5. A subject is set and cleared.
 * 6. Text that does not read keeps the request and records an error; a restore
 *    sets both.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Lists selection, visibility, color, view, time, finding location and subject transitions.
 * @evidence contracts/development/testing.md#behavioral-verification Passes the public reducer successive action records and compares resulting request fields or identity at the point each decision owns.
 * @evidence contracts/development/testing.md#independent-expectations Literal paths, color values, times and views identify the effect of each action. Repeating the selected path preserves it once and clearing an option restores that option's stated default.
 */
export function test_viewer_inspector_reduce_state(): void {
  verify();
}
