import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { varyHumanOffset } from "./varyHumanOffset";

describe("varyHumanOffset", async () => {
  const body = await humanFixtureBody("m-average");
  const context = (seed: string): IAutoMovieMotionHumanActionContext => motionActionContext(body, {}, { seed });

  test("keeps every offset within its bound: normals truncated at 2 spreads, the deviation shrunk to fit", () => {
    for (const seed of ["a", "b", "c", "d", "e", "f", "g", "h"])
      for (const dimensions of [1, 2, 3] as const) {
        const { offset, use } = varyHumanOffset(context(seed), { key: "aim", deviation: 0.05, bound: 0.04, dimensions });
        assert.equal(offset.length, dimensions);
        assert.ok(Math.hypot(...offset) <= 0.04 + 1e-15);
        assert.equal(use.value, Math.hypot(...offset));
      }
  });

  test("scales its draw with the deviation where the bound does not bind", () => {
    const small = varyHumanOffset(context("s"), { key: "aim", deviation: 0.01, bound: 1, dimensions: 2 });
    const large = varyHumanOffset(context("s"), { key: "aim", deviation: 0.03, bound: 1, dimensions: 2 });
    small.offset.forEach((x: number, i: number): void => assert.ok(Math.abs(large.offset[i]! - 3 * x) < 1e-15));
  });

  test("gives zero offsets for a zero deviation, and refuses a negative deviation or bound", () => {
    assert.deepEqual(varyHumanOffset(context("z"), { key: "aim", deviation: 0, bound: 1, dimensions: 3 }).offset, [0, 0, 0]);
    assert.throws(() => varyHumanOffset(context("z"), { key: "aim", deviation: -0.1, bound: 1, dimensions: 1 }), AutoMovieMotionHumanRefusal);
    assert.throws(() => varyHumanOffset(context("z"), { key: "aim", deviation: 0.1, bound: -1, dimensions: 1 }), AutoMovieMotionHumanRefusal);
  });
});
