import type { IAutoMovieScheduleCue } from "@automovie/interface";

import { assert, describe, it } from "../../../../../../../tooling/test-runner/src/support/unit";
import type { Context } from "./Context";
import { times } from "./times";

const context = (offset: number, cues: readonly number[]): Context =>
  ({
    offset,
    cue: (): IAutoMovieScheduleCue[] =>
      cues.map((time: number) => ({ time }) as IAutoMovieScheduleCue),
  }) as unknown as Context;

describe("times", () => {
  it("returns distinct local seconds in increasing order", () => {
    assert.deepEqual(times(context(10, [13, 11, 13, 12, 11]), "hoof"), [1, 2, 3]);
  });

  it("returns no instant for an empty track", () => {
    assert.deepEqual(times(context(0, []), "hoof"), []);
  });
});
