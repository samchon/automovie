import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readHumanPhasePause } from "./readHumanPhasePause";

describe("readHumanPhasePause", () => {
  test("reads each named pause in seconds, longer for each step up", () => {
    assert.deepEqual(
      (["none", "brief", "beat", "long"] as const).map(readHumanPhasePause),
      [0, 0.15, 0.4, 0.8],
    );
  });
});
