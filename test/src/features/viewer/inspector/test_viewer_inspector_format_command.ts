import { test_viewer_inspector_format_command as verify } from "../../../../../packages/viewer/src/inspector/test_viewer_inspector_format_command.test";

/**
 * `AutoMovieViewerInspector.formatCommand` writes a request as `automovie capture`
 * options, single-quoting an argument a shell would split.
 *
 * Scenarios:
 *
 * 1. "at=1" is the option "--at=1" and the text "automovie capture --at=1".
 * 2. A subject "a b's" is quoted as '--subject=a b'''s'.
 * 3. A PowerShell command invokes the quoted host executable with `&`.
 *    Single-quoted module and request arguments double literal ASCII and smart
 *    single quotes and keep the dollar sign literal.
 * 4. A supplied PowerShell script prefix with plain arguments is sent as is.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies the plain invocation and quoted arguments, including PowerShell executable and path handling.
 * @evidence contracts/development/testing.md#behavioral-verification Passes structured command arguments into the formatter and compares the emitted shell text without launching either command.
 * @evidence contracts/development/testing.md#independent-expectations Expected literals encode spaces and embedded quotes in their respective shell syntax. Distinct executable and script-prefix cases establish when PowerShell needs the invocation operator.
 */
export function test_viewer_inspector_format_command(): void {
  verify();
}
