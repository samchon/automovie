import { test_viewer_inspector_picks as verify } from "../../../../../packages/viewer/test/integration/test_viewer_inspector_picks";

/**
 * The inspector shows the picks of the request it draws: each point marked on
 * the picture by its order and its ordered hits listed for the panel.
 *
 * Scenarios:
 *
 * 1. A paused clay picture of two quads, `hero` at x = -2 and `prop` at x = 2,
 *    picks three points across the middle row. The mount reports the hero, then
 *    nothing, then the prop, each with its delivered `MeshBasicMaterial` though
 *    the clay shade is applied, which stays applied after the query.
 * 2. The description marks each point at its fractions of the picture with its
 *    order and lists each hit's path, node, material, opacity, depth and
 *    point.
 * 3. Playing clears the report once and then reports nothing.
 *
 * Guards: a mount that picks through the applied inspection reports the clay
 * `MeshLambertMaterial`; one that never reports leaves the panel unanswered.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Drives the real scene mount with the recording host and reads what its report receives, then the panel's own description of it.
 * @evidence contracts/development/testing.md#independent-expectations The camera stands 8 m back on +Z with a 40 degree vertical field at 16:9, so u = 0.3 is the ray through x = -0.4 * 8 tan 20 deg * 16 / 9 on the quads' plane at depth 8, inside the hero's [-3, -1]; u = 0.5 passes between the quads.
 */
export function test_viewer_inspector_picks(): Promise<void> {
  return verify();
}
