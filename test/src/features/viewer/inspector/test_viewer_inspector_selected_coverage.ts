import { test_viewer_inspector_selected_coverage as verify } from "../../../integration/viewer/test_viewer_inspector_selected_coverage";

/**
 * A path selection reads original coverage and findings from the same placed
 * packets available to the Viewer and to a retained capture. A complete layer
 * can give no receipt for an unrelated or unaddressed pair.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies selected path boundaries, original placed and retained clocks, distinct observed statuses and historical records without path metadata.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public static, swept and placed-check producers, reduces their published packets, and compares the shared selected display against the admitted serialized capture while inspecting exact source objects.
 * @evidence contracts/development/testing.md#independent-expectations Two unit boxes at 0.9 m centres overlap by 0.1 m. The named 0.25 m allowance excludes the static finding only while active. Its start falls inside the independently supplied swept interval, deferring that cell. A valid identity transform is clear, an explicit missing solver receipt is unsupported, and the later tested frame after the allowance must retain the observed pair.
 */
export function test_viewer_inspector_selected_coverage(): Promise<void> {
  return verify();
}
