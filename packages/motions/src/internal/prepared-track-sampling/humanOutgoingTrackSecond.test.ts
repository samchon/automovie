import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanOutgoingTrackSecond } from "./humanOutgoingTrackSecond";

test("reads a track ending at the time just before its end", () => {
  const read: number = humanOutgoingTrackSecond(2, 2);
  assert.ok(read < 2);
  // The next double up from the read is the end itself.
  assert.equal(read + Number.EPSILON, 2);
});

test("keeps every other time", () => {
  assert.equal(humanOutgoingTrackSecond(1.5, 2), 1.5);
  assert.equal(humanOutgoingTrackSecond(0, 2), 0);
});
