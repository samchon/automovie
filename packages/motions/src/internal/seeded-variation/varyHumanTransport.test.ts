import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_VARIATION_FREE } from "./HUMAN_VARIATION_FREE";
import { varyHumanTransport } from "./varyHumanTransport";

describe("varyHumanTransport", async () => {
  const context = motionActionContext(await humanFixtureBody("m-average"), {});

  test("refuses negative transport distances", () => {
    assert.throws(
      () => varyHumanTransport(context, { distance: -0.2, target: 0.1 }),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal && error.axis === "distance",
    );
  });

  test("evaluates Fitts' law at the unconstrained transport width with zero scatter", () => {
    const result = varyHumanTransport(context, { distance: 0.6, target: 0.01 });
    assert.equal(result.scatter, 0);
    const a: number = result.uses[0]!.value;
    const b: number = result.uses[1]!.value;
    const expected: number = a + b * Math.log2(0.6 / HUMAN_VARIATION_FREE + 1);
    assert.ok(Math.abs(result.duration - expected) < 1e-12);
  });
});
