import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanFramePosture } from "./prepareHumanFramePosture";

const context = {} as IAutoMovieMotionHumanActionContext;
const posture = {} as IAutoMovieMotionHumanPosture;

describe("prepareHumanFramePosture", () => {
  test("reads a live posture from the input given at each second", () => {
    const read = prepareHumanFramePosture(context, "live");
    const seconds: number[] = [];
    assert.equal(read(0.4, (t: number) => (seconds.push(t), posture)), posture);
    assert.deepEqual(seconds, [0.4]);
  });

  test("keeps a bound posture reader as the reader itself", () => {
    const before = (_t: number): IAutoMovieMotionHumanPosture => posture;
    assert.equal(prepareHumanFramePosture(context, before), before);
  });
});
