import type { IAutoMovieScheduleCue } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, it } from "../../../../../../../test/src/support/unit";
import type { Context } from "./Context";
import { times } from "./times";

describe("times", async () => {
  const body = await humanFixtureBody("m-average");
  const context = (offset: number, cues: readonly number[]): Context => ({
    ...motionActionContext(body, { on: "horse", duration: 4 }, { offset }),
    cue: (): IAutoMovieScheduleCue[] =>
      cues.map((time: number) => ({ name: "hoof", time })),
  });
  it("returns distinct local seconds in increasing order", () => {
    assert.deepEqual(times(context(10, [13, 11, 13, 12, 11]), "hoof"), [1, 2, 3]);
  });

  it("returns no instant for an empty track", () => {
    assert.deepEqual(times(context(0, []), "hoof"), []);
  });
});
