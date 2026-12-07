import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhasesScaled,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareAuthoredHumanPhaseSequence } from "./prepareAuthoredHumanPhaseSequence";

const HIP_SCALED: IAutoMovieMotionHumanPhasesScaled = {
  type: "scaled",
  by: "hipHeight",
  duration: 0.75,
  reference: 0.75,
};

async function baseContext(): Promise<IAutoMovieMotionHumanActionContext> {
  return motionActionContext(await humanFixtureBody("m-average"), {});
}

function refuses(axis: string, value: unknown): (error: unknown) => boolean {
  return (error: unknown): boolean =>
    error instanceof AutoMovieMotionHumanRefusal &&
    error.kind === "parameter" &&
    error.axis === axis &&
    error.value === value;
}

describe("prepareAuthoredHumanPhaseSequence", () => {
  test("opens each phase where the earlier phases' seconds end, at a neutral manner", async () => {
    const context = await baseContext();
    const phases = prepareAuthoredHumanPhaseSequence(context, {
      phases: [
        { name: "reach", length: 1 },
        { name: "hold", length: 0.5, still: true },
        { name: "quiet", length: 0.25, event: false },
      ],
    });
    assert.equal(phases.time("reach"), 0);
    assert.equal(phases.time("hold"), 1);
    assert.equal(phases.time("quiet"), 1.5);
    assert.equal(phases.end, 1.75);
    assert.deepEqual(
      phases.events().map(({ name }): string => name),
      ["reach", "hold"],
    );
  });

  test("applies pace to moving and still scaled spans while keeping fixed spans unscaled by pace", async () => {
    const context = await baseContext();
    const taller: IAutoMovieMotionHumanActionContext = {
      ...context,
      body: {
        ...context.body,
        measure: {
          ...context.body.measure,
          hipHeight: 3,
          thigh: 0.375,
          shank: 0.5,
          stature: 1.75,
        },
      },
    };
    const phases = prepareAuthoredHumanPhaseSequence(taller, {
      manner: { pace: 2 },
      phases: [
        { name: "move", length: HIP_SCALED },
        {
          name: "plant",
          length: { type: "scaled", by: "legLength", duration: 0.5, reference: 0.21875 },
          fixed: true,
        },
        {
          name: "hold",
          length: { type: "scaled", by: "stature", duration: 2, reference: 7 },
          still: true,
        },
        {
          name: "marker",
          length: { ...HIP_SCALED, duration: 0, reference: Number.MIN_VALUE },
        },
      ],
    });
    assert.deepEqual(
      [phases.time("plant"), phases.time("hold"), phases.time("marker"), phases.end],
      [0.75, 1.75, 2.25, 2.25],
    );
    assert.equal(phases.uses, undefined);
  });

  test("refuses reserved or repeated names, collapsed sequences, and non-positive scaled references", async () => {
    const context = await baseContext();
    assert.throws(
      (): unknown =>
        prepareAuthoredHumanPhaseSequence(context, {
          phases: [
            { name: "a", length: 1 },
            { name: "end", length: 1 },
          ],
        }),
      refuses("phases[1].name", "end"),
    );
    assert.throws(
      (): unknown =>
        prepareAuthoredHumanPhaseSequence(context, {
          phases: [
            { name: "a", length: 1 },
            { name: "b", length: 1 },
            { name: "a", length: -1 },
          ],
        }),
      refuses("phases[2].name", "a"),
    );
    assert.throws(
      (): unknown =>
        prepareAuthoredHumanPhaseSequence(context, {
          phases: [
            { name: "a", length: 0 },
            { name: "b", length: 0 },
          ],
        }),
      refuses("phases", 2),
    );
    assert.throws(
      (): unknown =>
        prepareAuthoredHumanPhaseSequence(context, {
          phases: [
            { name: "move", length: HIP_SCALED },
            { name: "marker", length: { ...HIP_SCALED, duration: 0, reference: 0 } },
          ],
        }),
      refuses("phases[1].length.reference", 0),
    );
  });
});
