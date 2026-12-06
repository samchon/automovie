import type { IAutoMovieScheduleCue } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";
import { assert, describe, it } from "../../../../../../../tooling/test-runner/src/support/unit";
import type { Context } from "./Context";
import { instant } from "./instant";

const context = (cues: readonly number[]): Context =>
  ({
    offset: 1,
    params: { duration: 4 },
    cue: (): IAutoMovieScheduleCue[] =>
      cues.map((time: number) => ({ time }) as IAutoMovieScheduleCue),
  }) as unknown as Context;

describe("instant", () => {
  it("reads the one cue inside the ride, ends included", () => {
    assert.equal(instant(context([3]), "jump", "jump"), 2);
    assert.equal(instant(context([1]), "jump", "jump"), 0);
    assert.equal(instant(context([5]), "jump", "jump"), 4);
  });

  it("ignores cues outside the ride and duplicates of the one inside", () => {
    assert.equal(instant(context([0, 3, 3, 9]), "jump", "jump"), 2);
  });

  it("refuses a track with no instant or several in the ride", () => {
    assert.throws(() => instant(context([]), "jump", "jump"), AutoMovieMotionHumanRefusal);
    assert.throws(() => instant(context([2, 3]), "jump", "jump"), AutoMovieMotionHumanRefusal);
  });
});
