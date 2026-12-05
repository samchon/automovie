import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhasesScaled,
} from "@automovie/interface";
import { AutoMovieMotionHumanPhases } from "@automovie/motions";

import { humanFixtureBody } from "../../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/features/internal/motionActionContext";
import { assert, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { readScaledPhaseLength } from "./readScaledPhaseLength";

const HIP: IAutoMovieMotionHumanPhasesScaled = {
  type: "scaled",
  by: "hipHeight",
  duration: 0.75,
  reference: 0.75,
};
const STATURE: IAutoMovieMotionHumanPhasesScaled = {
  type: "scaled",
  by: "stature",
  duration: 2,
  reference: 7,
};

test("scales moving seconds by the square root of the body measure ratio", async () => {
  const reference = await context(0.75);
  const taller = withHipHeight(reference, 3);
  assert.equal(readScaledPhaseLength(reference, "approach", HIP), 0.75);
  assert.equal(readScaledPhaseLength(taller, "approach", HIP), 1.5);
  assert.equal(readScaledPhaseLength(taller, "release", STATURE), 1);
  assert.equal(
    readScaledPhaseLength(taller, "marker", { ...HIP, duration: 0, reference: Number.MIN_VALUE }),
    0,
  );
});

test("keeps the default return as long as the scaled approach and admits an explicit return", async () => {
  const taller = await context(3);
  const holding = AutoMovieMotionHumanPhases.of(taller, {
    approach: HIP,
    hold: 0.25,
  });
  const explicit = AutoMovieMotionHumanPhases.of(taller, {
    approach: HIP,
    release: STATURE,
  });
  assert.deepEqual([holding.time("contact"), holding.time("release"), holding.end], [1.5, 1.75, 3.25]);
  assert.deepEqual([explicit.time("release"), explicit.end], [1.5, 2.5]);
});

test("applies pace to moving and still spans while a fixed leg span keeps its time", async () => {
  const taller = await context(3);
  const phases = AutoMovieMotionHumanPhases.sequence(taller, {
    manner: { pace: 2 },
    phases: [
      { name: "move", length: HIP },
      {
        name: "plant",
        length: { type: "scaled", by: "legLength", duration: 0.5, reference: 0.21875 },
        fixed: true,
      },
      { name: "hold", length: STATURE, still: true },
      { name: "marker", length: { ...HIP, duration: 0, reference: Number.MIN_VALUE } },
    ],
  });
  assert.deepEqual(
    [phases.time("plant"), phases.time("hold"), phases.time("marker"), phases.end],
    [0.75, 1.75, 2.25, 2.25],
  );
  assert.equal(phases.uses, undefined);
});

test("reports the unscaled invalid duration and the zero reference on their own axes", async () => {
  const taller = await context(3);
  assert.throws(
    () => AutoMovieMotionHumanPhases.of(taller, {
      approach: HIP,
      release: { ...HIP, duration: -0.25 },
    }),
    (error: unknown): boolean => {
      assert.ok(error instanceof AutoMovieMotionHumanRefusal);
      assert.equal(error.kind, "parameter");
      assert.equal(error.axis, "spec.release.duration");
      assert.equal(error.value, -0.25);
      assert.deepEqual(error.feasible, { kind: "range", minimum: 0, maximum: null, unit: "s" });
      return true;
    },
  );
  assert.throws(
    () => AutoMovieMotionHumanPhases.sequence(taller, {
      phases: [
        { name: "move", length: HIP },
        { name: "marker", length: { ...HIP, duration: 0, reference: 0 } },
      ],
    }),
    (error: unknown): boolean => {
      assert.ok(error instanceof AutoMovieMotionHumanRefusal);
      assert.equal(error.kind, "parameter");
      assert.equal(error.axis, "phases[1].length.reference");
      assert.equal(error.value, 0);
      assert.deepEqual(error.feasible, {
        kind: "range",
        minimum: 0,
        maximum: null,
        unit: "m",
        open: "minimum",
      });
      return true;
    },
  );
});

async function context(hipHeight: number): Promise<IAutoMovieMotionHumanActionContext> {
  return withHipHeight(
    motionActionContext(await humanFixtureBody("m-average"), {}, { offset: 8 }),
    hipHeight,
  );
}

function withHipHeight(
  input: IAutoMovieMotionHumanActionContext,
  hipHeight: number,
): IAutoMovieMotionHumanActionContext {
  return {
    ...input,
    body: {
      ...input.body,
      measure: { ...input.body.measure, hipHeight, thigh: 0.375, shank: 0.5, stature: 1.75 },
    },
  };
}
