import { test_viewer_inspector_locate_inspector_finding as verify } from "../../../../../packages/viewer/src/inspector/test_viewer_inspector_locate_inspector_finding.test";

/**
 * A finding moves the inspector to its witness second with the drawn owners of
 * its paths labelled.
 *
 * Scenarios:
 *
 * 1. A witness at 2.25 s naming a drawn actor, a cord segment, a formation slot, a
 *    batch instance and a transform field below a dotted bone name labels the
 *    actor, the cord, the formation, the batch mesh and the whole dotted bone,
 *    each once, in finding order.
 * 2. A path with no drawn owner, such as an anonymous mesh key, is left out, and a
 *    finding with no drawn path clears the labels.
 * 3. The reducer accepts the located edit from a playing range: the request names
 *    one explicit second and only the located labels.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the owner-path resolution cases, including derived paths and absent targets.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the locator with explicit drawn roots and a diagnostic whose paths include derived and repeated owners.
 * @evidence contracts/development/testing.md#independent-expectations The supplied exact drawable roots establish which descendant or slot paths can be labeled. Repeated references to the same owner yield one label.
 */
export function test_viewer_inspector_locate_inspector_finding(): void {
  verify();
}
