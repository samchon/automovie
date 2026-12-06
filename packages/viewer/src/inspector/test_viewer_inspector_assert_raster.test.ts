import { TestValidator } from "../../../../tooling/test-runner/src/support/TestValidator";

import { assertInspectorRaster } from "../internal/inspection/assertInspectorRaster";

/**
 * `assertInspectorRaster` refuses a subject whose clock or picture is not
 * positive, naming the subject and the field.
 *
 * Scenarios:
 *
 * 1. A subject of 2 s, 24 fps and 64 by 32 passes.
 * 2. A zero duration, rate, width or height is refused with the subject's name and
 *    the field in the message.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the admitted raster and independent refusal fields.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the raster guard on a valid subject and then sets one field at a time to zero, checking the diagnostic for the subject and field.
 * @evidence contracts/development/testing.md#independent-expectations The literal two-second, 24 Hz, 64 by 32 subject admits positive values. Zero independently violates each clock or size boundary.
 */
export function test_viewer_inspector_assert_raster(): void {
  function scene(
    patch: Partial<{
      durationSeconds: number;
      fps: number;
      width: number;
      height: number;
    }>,
  ): { durationSeconds: number; fps: number; width: number; height: number } {
    return {
      durationSeconds: 2,
      fps: 24,
      width: 64,
      height: 32,
      ...patch,
    };
  }
  assertInspectorRaster("hero", scene({}));
  for (const [field, patch] of [
    ["duration", { durationSeconds: 0 }],
    ["fps", { fps: 0 }],
    ["width", { width: 0 }],
    ["height", { height: 0 }],
  ] as const) {
    let message: string = "";
    try {
      assertInspectorRaster("hero", scene(patch));
    } catch (error) {
      message = error instanceof Error ? error.message : "";
    }
    TestValidator.equals(
      field,
      message.includes('"hero"') && message.includes(field),
      true,
    );
  }
}
