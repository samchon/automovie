import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { drawHumanVariationBetween } from "./drawHumanVariationBetween";

describe("drawHumanVariationBetween", () => {
  const props: IAutoMovieMotionHumanVariation.IBetween = {
    key: "test.between",
    minimum: 1.6,
    maximum: 2.1,
    source: { type: "derived", formula: "the test's bounds", from: [] },
  };

  async function draw(
    seed: string,
    between: IAutoMovieMotionHumanVariation.IBetween = props,
  ): Promise<IAutoMovieMotionHumanVariation.IQuantified> {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    return drawHumanVariationBetween(
      motionActionContext(body, {}, { seed }),
      between,
    );
  }

  test("draws within the bounds, the same for a seed and another for another", async () => {
    const values: number[] = [];
    for (const seed of ["a", "b", "c", "d"]) {
      const drawn: IAutoMovieMotionHumanVariation.IQuantified = await draw(seed);
      assert.ok(drawn.value >= 1.6 && drawn.value <= 2.1, `${drawn.value}`);
      assert.deepEqual(drawn.use, {
        key: "test.between",
        value: drawn.value,
        source: props.source,
      });
      assert.equal((await draw(seed)).value, drawn.value);
      values.push(drawn.value);
    }
    assert.equal(new Set(values).size, values.length);
  });

  test("returns the bound itself when both bounds are equal", async () => {
    assert.equal((await draw("a", { ...props, maximum: 1.6 })).value, 1.6);
  });

  test("refuses a maximum below the minimum", async () => {
    await assert.rejects(
      draw("a", { ...props, maximum: 1 }),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.axis === "maximum",
    );
  });
});
