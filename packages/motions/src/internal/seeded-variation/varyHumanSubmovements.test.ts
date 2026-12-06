import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { varyHumanSubmovements } from "./varyHumanSubmovements";

describe("varyHumanSubmovements", async () => {
  const context = motionActionContext(await humanFixtureBody("m-average"), {});

  test("refuses negative distance, negative target width, or non-positive duration", () => {
    for (const [props, axis] of [
      [{ key: "k", distance: -0.1, target: 0.02, duration: 0.5 }, "distance"],
      [{ key: "k", distance: 0.3, target: -0.02, duration: 0.5 }, "target"],
      [{ key: "k", distance: 0.3, target: 0.02, duration: 0 }, "duration"],
    ] as const) {
      assert.throws(
        () => varyHumanSubmovements(context, props),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal && error.axis === axis,
      );
    }
  });

  test("handles zero distance as a single zero-amplitude stroke", () => {
    const move = varyHumanSubmovements(context, {
      key: "still",
      distance: 0,
      target: 0.02,
      duration: 0.5,
    });
    assert.equal(move.strokes.length, 1);
    assert.equal(move.strokes[0]!.amplitude, 0);
    assert.equal(move.ratio(0.5), 0);
  });

  test("conserves total normalized amplitude to 1 and partitions [0, 1] contiguously", () => {
    const move = varyHumanSubmovements(context, {
      key: "reach",
      distance: 0.5,
      target: 0.01,
      duration: 0.8,
      skill: motionActionContext.skill(0, "sub"),
    });
    assert.ok(move.strokes.length >= 1);
    assert.equal(move.strokes[0]!.start, 0);
    assert.equal(move.strokes.at(-1)!.end, 1);
    for (let i: number = 1; i < move.strokes.length; ++i)
      assert.equal(move.strokes[i]!.start, move.strokes[i - 1]!.end);
    const totalAmp: number = move.strokes.reduce((s, st) => s + st.amplitude, 0);
    assert.ok(Math.abs(totalAmp - 1) < 1e-12, `sum=${totalAmp}`);
    assert.ok(Math.abs(move.ratio(0) - 0) < 1e-12);
    assert.ok(Math.abs(move.ratio(1) - 1) < 1e-12);
  });
});
