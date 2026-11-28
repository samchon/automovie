import { AutoMovieArchetypeRefusal } from "@automovie/archetypes";
import { TestValidator } from "@nestia/e2e";
import { strict as assert } from "node:assert";

import { ArchetypeTrackTime } from "../../../../../packages/archetypes/src/core/internal/ArchetypeTrackTime";

/**
 * A mechanism reads its prepared interval without overflowing elapsed time.
 *
 * Scenarios:
 *
 * 1. A three-second interval starting at -2 ends at 1, and the greatest finite and
 *    infinite samples on either side hold their nearest endpoints.
 * 2. A duration that rounds away at its start leaves no later end and refuses on
 *    the start.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names held interval samples and the axis for an unrepresentable endpoint.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the actual prepared clock at finite and infinite extremes and exercises the structured refusal for an endpoint that rounds onto its start.
 * @evidence contracts/development/testing.md#independent-expectations A start of -2 plus duration 3 gives an end at 1. All earlier and later times hold their respective nearest endpoints.
 */
export function test_archetypes_internal_track_clock(): void {
  const start: number = -2;
  const duration: number = 3;
  const end: number = ArchetypeTrackTime.end("track", start, duration);
  function read(time: number): number {
    return ArchetypeTrackTime.elapsed(time, start, end, duration);
  }
  TestValidator.equals(
    "the closed interval and held elapsed times",
    [
      end,
      read(-Infinity),
      read(-Number.MAX_VALUE),
      read(-0.5),
      read(Number.MAX_VALUE),
      read(Infinity),
    ],
    [1, 0, 0, 1.5, 3, 3],
  );

  assert.throws(
    () => ArchetypeTrackTime.end("track", 1, Number.MIN_VALUE),
    (error: unknown): boolean =>
      error instanceof AutoMovieArchetypeRefusal && error.axis === "start",
  );
}
