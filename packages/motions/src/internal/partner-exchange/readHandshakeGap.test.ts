import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { readHandshakeGap } from "./readHandshakeGap";

describe("readHandshakeGap", () => {
  test("is the same whichever partner is named first", async () => {
    const tall: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const small: IAutoMovieMotionHumanBody = await humanFixtureBody("f-small");
    for (const side of ["left", "right"] as const)
      assert.ok(Math.abs(readHandshakeGap(tall, small, side) - readHandshakeGap(small, tall, side)) < 1e-12, side);
  });

  test("stands the partners apart by less than their two arms' full reach", async () => {
    const tall: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const small: IAutoMovieMotionHumanBody = await humanFixtureBody("f-small");
    const arms = (body: IAutoMovieMotionHumanBody): number => body.measure.upperArm + body.measure.forearm + body.measure.hand;
    for (const [a, b] of [
      [tall, tall],
      [tall, small],
      [small, small],
    ] as const) {
      const gap: number = readHandshakeGap(a, b);
      assert.ok(gap > 0 && gap < arms(a) + arms(b), `${gap}`);
    }
  });

  test("defaults to the right hand", async () => {
    const tall: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const small: IAutoMovieMotionHumanBody = await humanFixtureBody("f-small");
    assert.equal(readHandshakeGap(tall, small), readHandshakeGap(tall, small, "right"));
  });
});
