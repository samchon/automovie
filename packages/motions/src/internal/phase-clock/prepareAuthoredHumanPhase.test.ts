import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhasesScaled,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareAuthoredHumanPhase } from "./prepareAuthoredHumanPhase";

const HIP_SCALED: IAutoMovieMotionHumanPhasesScaled = {
  type: "scaled",
  by: "hipHeight",
  duration: 0.75,
  reference: 0.75,
};

const STATURE_SCALED: IAutoMovieMotionHumanPhasesScaled = {
  type: "scaled",
  by: "stature",
  duration: 2,
  reference: 7,
};

async function baseContext(): Promise<IAutoMovieMotionHumanActionContext> {
  return motionActionContext(await humanFixtureBody("m-average"), {});
}

function scaledContext(
  context: IAutoMovieMotionHumanActionContext,
  hipHeight: number,
): IAutoMovieMotionHumanActionContext {
  return {
    ...context,
    body: {
      ...context.body,
      measure: {
        ...context.body.measure,
        hipHeight,
        thigh: 0.375,
        shank: 0.5,
        stature: 1.75,
      },
    },
  };
}

describe("prepareAuthoredHumanPhase", () => {
  test("lays the delay, approach, hold and release out as a phrase, the release mirroring the approach", async () => {
    const context = await baseContext();
    const phases = prepareAuthoredHumanPhase(context, {
      approach: 1,
      hold: 0.5,
      delay: 0.25,
    });
    assert.deepEqual(
      (["start", "approach", "contact", "release", "end"] as const).map(phases.time),
      [0, 0.25, 1.25, 1.75, 2.75],
    );
    assert.deepEqual(
      phases.events().map(({ name, time }): [string, number] => [name, time]),
      [
        ["ready", 0.25],
        ["strokeStart", 0.25],
        ["approach", 0.25],
        ["stroke", 1.25],
        ["contact", 1.25],
        ["strokeEnd", 1.75],
        ["relax", 1.75],
        ["release", 1.75],
      ],
    );
  });

  test("takes the release's own length when given and mirrors scaled lengths by default", async () => {
    const context = await baseContext();
    const phases = prepareAuthoredHumanPhase(context, { approach: 1, release: 0.5 });
    assert.equal(phases.time("contact"), 1);
    assert.equal(phases.end, 1.5);

    // hipHeight 3 m vs 0.75 m scales by sqrt(4) = 2 (1.5 s); stature 1.75 m vs 7 m scales by sqrt(1/4) = 0.5 (1 s).
    const taller: IAutoMovieMotionHumanActionContext = scaledContext(context, 3);
    const mirrored = prepareAuthoredHumanPhase(taller, {
      approach: HIP_SCALED,
      hold: 0.25,
    });
    const explicit = prepareAuthoredHumanPhase(taller, {
      approach: HIP_SCALED,
      release: STATURE_SCALED,
    });
    assert.deepEqual(
      [mirrored.time("contact"), mirrored.time("release"), mirrored.end],
      [1.5, 1.75, 3.25],
    );
    assert.deepEqual([explicit.time("release"), explicit.end], [1.5, 2.5]);
  });

  test("refuses a negative delay, a collapsed phrase, or an invalid scaled duration on its own axis", async () => {
    const context = await baseContext();
    assert.throws(
      (): unknown => prepareAuthoredHumanPhase(context, { approach: 1, delay: -0.25 }),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === "spec.wait",
    );
    assert.throws(
      (): unknown => prepareAuthoredHumanPhase(context, { approach: 0 }),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === "spec",
    );
    assert.throws(
      (): unknown =>
        prepareAuthoredHumanPhase(scaledContext(context, 3), {
          approach: HIP_SCALED,
          release: { ...HIP_SCALED, duration: -0.25 },
        }),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === "spec.release.duration" &&
        error.value === -0.25,
    );
  });
});
