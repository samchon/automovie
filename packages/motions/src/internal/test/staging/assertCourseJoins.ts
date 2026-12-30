import assert from "node:assert/strict";

import type { IPlayedActs } from "./IPlayedActs";
import { assertActJoins } from "./assertActJoins";
import { assertJoined } from "./assertJoined";

/** Check both one-sided derivatives where playback continues, including a landing tied to the course end. */
export function assertCourseJoins(
  played: Required<IPlayedActs>,
  body: string,
  parts: readonly (string | null)[],
  beats: readonly string[],
): void {
  assert.ok(beats.length >= 3);
  const end = played.second(beats.at(-1)!);
  assert.equal(played.second(beats.at(-2)!), end, "the course ends at the final beat");
  // A closed endpoint has no outgoing segment. Check the tied end separately
  // so event order between two names of the same instant is immaterial.
  const tied = end === played.motion.interval.end ? 2 : 1;
  assertActJoins(played, body, parts, beats.slice(0, -tied));
  assertJoined(played, body, parts, beats.slice(-tied));
}
