import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { varyHumanAccuracy } from "./varyHumanAccuracy";

describe("varyHumanAccuracy", async () => {
  const context = motionActionContext(await humanFixtureBody("m-average"), {});

  test("refuses negative distance or target width", () => {
    for (const [props, axis] of [
      [{ distance: -0.1, target: 0.05 }, "distance"],
      [{ distance: 0.3, target: -0.01 }, "target"],
    ] as const) {
      assert.throws(
        () => varyHumanAccuracy(context, props),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal && error.axis === axis,
      );
    }
  });

  test("satisfies Schmidt's impulse-variability law scatter = k * distance / duration", () => {
    const result = varyHumanAccuracy(context, { distance: 0.4, target: 0.05 });
    const k: number = result.uses[0]!.value;
    assert.ok(result.duration > 0);
    assert.ok(Math.abs(result.scatter - (k * 0.4) / result.duration) < 1e-15);

    // Zero distance yields zero scatter.
    const still = varyHumanAccuracy(context, { distance: 0, target: 0.05 });
    assert.equal(still.scatter, 0);
  });
});
