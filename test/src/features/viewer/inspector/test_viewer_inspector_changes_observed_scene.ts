import { test_viewer_inspector_changes_observed_scene as verify } from "../../../../../packages/viewer/src/inspector/test_viewer_inspector_changes_observed_scene.test";

/**
 * `changesObservedScene` is true when an inspection changes the scene an
 * observer would read.
 *
 * Scenarios:
 *
 * 1. The absent inspection, and one that changes only stroke or reach, picks a
 *    point or sets a grid no mark draws, do not.
 * 2. A part or hide pattern, a mark, a trail, a colour, a section, an underlay,
 *    another shade and a surface switched off each do.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the scene-changing options and the style or reach cases that leave an observed scene unchanged.
 * @evidence contracts/development/testing.md#behavioral-verification Parses literal inspection options, enables one option per case and calls the scene-change predicate on each typed request.
 * @evidence contracts/development/testing.md#independent-expectations Style and reach affect an existing display instruction alone. The chosen subset, hiding, glyph, trail, material, section, pass and surface options can change the scene the observer reads.
 */
export function test_viewer_inspector_changes_observed_scene(): void {
  verify();
}
