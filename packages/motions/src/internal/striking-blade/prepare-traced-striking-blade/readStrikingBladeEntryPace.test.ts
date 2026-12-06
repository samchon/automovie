import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { readStrikingBladeEntryPace } from "./readStrikingBladeEntryPace";

test("reads the minimum-jerk peak speed 15/8 of the mean over the ready span", () => {
  // A minimum-jerk stroke of length d over T peaks at 15d/(8T) (Flash and
  // Hogan 1985): 0.4 m in 0.5 s peaks at 1.5 m/s.
  assert.ok(Math.abs(readStrikingBladeEntryPace(0.4, 0.5) - 1.5) < 1e-12);
});

test("reads no pace for a stroke with no ready span", () => {
  assert.equal(readStrikingBladeEntryPace(0.4, 0), 0);
});
