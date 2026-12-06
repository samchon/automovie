import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { motionHumanVariation } from "./motionHumanVariation";

describe("motionHumanVariation", async () => {
  const context = motionActionContext(await humanFixtureBody("m-average"), {});

  test("returns undefined when variation is absent or zero", () => {
    assert.equal(motionHumanVariation(context, undefined), undefined);
    assert.equal(motionHumanVariation(context, {}), undefined);
    assert.equal(motionHumanVariation(context, { variation: 0 }), undefined);
  });

  test("refuses variation or consistency outside [0, 1]", () => {
    for (const [manner, axis] of [
      [{ variation: -0.1 }, "manner.variation"],
      [{ variation: 1.1 }, "manner.variation"],
      [{ variation: 0.5, consistency: -0.01 }, "manner.consistency"],
      [{ variation: 0.5, consistency: 1.01 }, "manner.consistency"],
    ] as const) {
      assert.throws(
        () => motionHumanVariation(context, manner),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "parameter" &&
          error.axis === axis,
      );
    }
  });

  test("overrides path and timing axes with consistency and namespaces series keys under variation/", () => {
    const plain = motionHumanVariation(context, { variation: 0.6 })!;
    assert.equal(plain.variation, 0.6);
    assert.equal(plain.skill, context.skill);

    const consistent = motionHumanVariation(context, { variation: 0.8, consistency: 0.9 })!;
    assert.equal(consistent.skill.axes.path, 0.9);
    assert.equal(consistent.skill.axes.timing, 0.9);
    assert.equal(consistent.skill.axes.balance, context.skill.axes.balance);

    // Series key is prefixed with "variation/".
    const seen: string[] = [];
    const tracked = motionHumanVariation(
      {
        skill: context.skill,
        series: (key: string) => {
          seen.push(key);
          return context.series(key);
        },
      },
      { variation: 0.5 },
    )!;
    tracked.series("reach");
    assert.deepEqual(seen, ["variation/reach"]);
  });
});
