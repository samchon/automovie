import { test_viewer_inspector_address_writer as verify } from "../../../../../packages/viewer/src/inspector/test_viewer_inspector_address_writer.test";

/**
 * `AutoMovieViewerInspector.createAddressWriter` replaces the page address's query
 * with the inspector's text, keeping its path and hash, and only when it
 * changes.
 *
 * Scenarios:
 *
 * 1. Text `shade=depth` on `/draw` with hash `#t` replaces the state with
 *    `/draw?shade=depth#t`.
 * 2. The same text again writes nothing.
 * 3. The empty text clears the query.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States when history is updated and what the URL retains.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the writer with a recording interface, repeats an address and clears its query, then reads all writes in order.
 * @evidence contracts/development/testing.md#independent-expectations A fixed /draw location and #t fragment remain in both expected URLs. Adding depth contributes one query and clearing restores the original path and fragment.
 */
export function test_viewer_inspector_address_writer(): void {
  verify();
}
