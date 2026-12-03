import { AutoMovieRenderCapture } from "@automovie/render";
import { TestValidator } from "@nestia/e2e";

/**
 * `formatCapturePlanRequest` writes the keys that differ from the absent
 * request.
 *
 * Scenarios:
 *
 * 1. A request read from values writes them back in the order subject, seconds,
 *    views and inspection keys.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines option order when printing an admitted request.
 * @evidence contracts/development/testing.md#behavioral-verification Formats a request parsed from subject, time, views and inspection tokens.
 * @evidence contracts/development/testing.md#independent-expectations The authored ordered pairs preserve subject and times while placing inspection values after capture values.
 */
export function test_render_capture_format_capture_plan_request(): void {
  const values: [string, string][] = [
    ["subject", "hero"],
    ["at", "1,2.5"],
    ["views", "front;top"],
    ["stroke", "4"],
  ];
  TestValidator.equals(
    "round trip",
    AutoMovieRenderCapture.formatPlanRequest(
      AutoMovieRenderCapture.parsePlanRequest(new Map(values)),
    ),
    values,
  );
}
