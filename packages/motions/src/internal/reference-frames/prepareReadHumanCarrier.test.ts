import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareReadHumanCarrier } from "./prepareReadHumanCarrier";

describe("prepareReadHumanCarrier", () => {
  test("holds the entry posture at every second when nothing carries the action", () => {
    const posture = { root: { x: 0, y: 1, z: 0 } };
    const read = prepareReadHumanCarrier({ entry: { posture }, carrier: undefined } as unknown as IAutoMovieMotionHumanActionContext);
    assert.equal(read(0), posture);
    assert.equal(read(3.25), posture);
  });
});
