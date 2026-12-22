import type {
  IAutoMovieCompilerLocation,
  IAutoMovieExpressionRecipe,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionPerformance,
  IAutoMovieMotionSample,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanPerformer, motionSession, readPerformance } from "../../../../internal/test/motions/humanPerformance";
import type { IHumanPlay } from "../../../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanPose } from "../pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanFaceAct } from "./AutoMovieMotionHumanFaceAct";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/face/AutoMovieMotionHumanFaceAct.test.ts",
  line: 18,
  column: 3,
};

const smile: IAutoMovieExpressionRecipe = {
  name: "smile",
  bases: [{ type: "preset", preset: "happy", weight: 0.8 }],
  channels: {},
};

const ENVELOPE = { onset: "rise", hold: "show", offset: "leave", end: "end" } as const;

/** A sequence of one-second phases with the named operations. */
function visit(
  operations: readonly IAutoMovieMotionHumanOperand<string>[],
  phases: readonly string[] = ["ease", "rise", "show", "leave"],
): IHumanPlay {
  return {
    name: "visit",
    law: {
      type: "human", timing: { type: "input" }, base: { type: "entered", props: {} },
      parts: [{ type: "inputs", name: "operations", over: ["base"] }], policy: {},
    },
    binding: {
      timing: { phases: phases.map((name) => ({ name, length: 1, fixed: true })) },
      groups: { operations },
    },
  };
}

function performance(performer: IAutoMovieMotionPerformance.IPerformer): IAutoMovieMotionPerformance {
  return { type: "performance", id: "face", location, performers: [performer] };
}

function prepare(performer: IAutoMovieMotionPerformance.IPerformer): (second: number) => IAutoMovieMotionSample {
  const prepared = motionSession().motion.author.prepare(performance(performer));
  if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
  return (second) => readPerformance(prepared.value, second).performers[0]!.motion!;
}

function weight(sample: IAutoMovieMotionSample, channel: string): number | undefined {
  return sample.expression?.blendshapes?.find((item) => item.channel === channel)?.weight;
}

describe("AutoMovieMotionHumanFaceAct", () => {
  test("express shows the authored share of the recipe between its hold and offset", () => {
    const read = prepare(humanPerformer(location, "a", [visit([
      AutoMovieMotionHumanFaceAct.express({ target: smile, intensity: 0.5, ...ENVELOPE }),
    ])]));
    assert.equal(weight(read(0.5), "mouthSmileLeft"), 0);
    assert.ok(Math.abs(weight(read(1.5), "mouthSmileLeft")! - 0.2) < 1e-9);
    assert.ok(Math.abs(weight(read(2.5), "mouthSmileLeft")! - 0.4) < 1e-9);
    assert.ok(Math.abs(weight(read(3.5), "mouthSmileLeft")! - 0.2) < 1e-9);
    assert.equal(weight(read(4), "mouthSmileLeft"), 0);
  });

  test("stagger shows the brows while the mouth is still at rest", () => {
    const phased: IAutoMovieExpressionRecipe = {
      name: "phased",
      bases: [],
      channels: { browInnerUp: 0.6, mouthSmileLeft: 0.6 },
    };
    const phases = ["ease", "upperOn", "upperFull", "lowerOn", "lowerFull", "leave", "tail"];
    const parts = AutoMovieMotionHumanFaceAct.stagger({
      target: phased,
      intensity: 1,
      upper: { onset: "upperOn", hold: "upperFull", offset: "tail", end: "end" },
      lower: { onset: "lowerOn", hold: "lowerFull", offset: "leave", end: "tail" },
    });
    const read = prepare(humanPerformer(location, "a", [visit([...parts], phases)]));
    assert.ok(weight(read(2.5), "browInnerUp")! > 0.59);
    assert.equal(weight(read(2.5), "mouthSmileLeft"), 0);
    assert.ok(weight(read(4.5), "mouthSmileLeft")! > 0.59);
  });

  test("syncBeat shows the face with the body pose as without it", () => {
    const nod = AutoMovieMotionHumanPose.add<string>({
      angles: { head: [12, 0, 0] }, start: "rise", end: "end",
      rise: { start: "rise", end: "show" }, fall: { start: "leave", end: "end" },
    });
    const paired = AutoMovieMotionHumanFaceAct.syncBeat({
      body: nod, target: smile, intensity: 0.5, ...ENVELOPE,
    });
    const both = prepare(humanPerformer(location, "a", [visit([...paired])]));
    const body = prepare(humanPerformer(location, "a", [visit([nod])]));
    for (const second of [0, 1.25, 2, 3.4]) {
      assert.deepEqual(both(second).pose, body(second).pose);
      assert.equal(body(second).expression, null);
    }
    assert.ok(Math.abs(weight(both(2.5), "mouthSmileLeft")! - 0.4) < 1e-9);
  });

  test("microExpress adds to a beat writing the same channel and is gone after its end", () => {
    const phases = ["lead", "baseOn", "rise", "high", "leave", "tail", "after"];
    const base = AutoMovieMotionHumanFaceAct.express({
      target: { name: "base", bases: [], channels: { mouthSmileLeft: 0.4 } },
      intensity: 1,
      onset: "lead", hold: "baseOn", offset: "after", end: "end",
    });
    const trace = AutoMovieMotionHumanFaceAct.microExpress({
      target: { name: "trace", bases: [], channels: { mouthSmileLeft: 0.3 } },
      intensity: 1,
      onset: "rise", hold: "high", offset: "leave", end: "tail",
    });
    const performer: IAutoMovieMotionPerformance.IPerformer = {
      ...humanPerformer(location, "a", [visit([base, ...trace], phases)]),
      face: { speechMouthAuthority: 1, emotionCarryThrough: 1, blendMode: "additive" },
    };
    const read = prepare(performer);
    // Every phase lasts one second, so its middle is half a second past its index.
    const shown = (phase: string): number =>
      weight(read(phases.indexOf(phase) + 0.5), "mouthSmileLeft")!;
    assert.ok(Math.abs(shown("baseOn") - 0.4) < 1e-9);
    assert.ok(Math.abs(shown("high") - 0.58) < 1e-9);
    assert.ok(Math.abs(shown("tail") - 0.4) < 1e-9);
  });

  test("a masked microExpress shows the mask after the trace on its own instants", () => {
    const phases = ["lead", "traceOn", "traceHigh", "traceOff", "maskOn", "maskHigh", "maskOff", "tail"];
    const parts = AutoMovieMotionHumanFaceAct.microExpress({
      target: { name: "trace", bases: [], channels: { browInnerUp: 0.5 } },
      intensity: 1,
      onset: "traceOn", hold: "traceHigh", offset: "traceOff", end: "maskOn",
      masking: {
        target: { name: "mask", bases: [], channels: { mouthPressLeft: 0.5 } },
        onset: "maskOn", hold: "maskHigh", offset: "maskOff", end: "tail",
      },
    });
    const read = prepare(humanPerformer(location, "a", [visit([...parts], phases)]));
    assert.ok(weight(read(2.5), "browInnerUp")! > 0.49);
    assert.equal(weight(read(2.5), "mouthPressLeft") ?? 0, 0);
    assert.equal(weight(read(5.5), "browInnerUp") ?? 0, 0);
    assert.ok(weight(read(5.5), "mouthPressLeft")! > 0.49);
  });

  test("every preset recipe compiles and moves its channels", () => {
    const affects = [
      "anger", "contempt", "disgust", "fear", "joy", "sadness", "surprise", "doubt",
    ] as const satisfies readonly AutoMovieMotionHumanFaceAct.MicroAffect[];
    const recipes = [
      ...affects.flatMap((affect) => (["left", "right"] as const).map((side) =>
        AutoMovieMotionHumanFaceAct.microTrace(affect, side))),
      ...Object.values(AutoMovieMotionHumanFaceAct.MICRO_MASKS),
    ];
    for (const target of recipes) {
      const read = prepare(humanPerformer(location, "a", [visit([
        AutoMovieMotionHumanFaceAct.express({ target, intensity: 1, ...ENVELOPE }),
      ])]));
      for (const channel of Object.keys(target.channels)) {
        assert.ok((weight(read(2.5), channel) ?? 0) > 0, `${target.name}: ${channel}`);
      }
    }
  });

  test("asymmetry keeps the leading side whole and scales the opposite by spillover", () => {
    const paired: IAutoMovieExpressionRecipe = {
      name: "paired",
      bases: [],
      channels: { mouthSmileLeft: 0.4, mouthSmileRight: 0.4 },
    };
    for (const side of ["left", "right"] as const) {
      const parts = AutoMovieMotionHumanFaceAct.asymmetry({
        target: paired, intensity: 1, side, spillover: 0.2, ...ENVELOPE,
      });
      const read = prepare(humanPerformer(location, "a", [visit([...parts])]));
      const leading = side === "left" ? "mouthSmileLeft" : "mouthSmileRight";
      const opposite = side === "left" ? "mouthSmileRight" : "mouthSmileLeft";
      assert.ok(Math.abs(weight(read(2.5), leading)! - 0.4) < 1e-9);
      assert.ok(Math.abs(weight(read(2.5), opposite)! - 0.08) < 1e-9);
    }
  });

  test("asymmetry shows the counter recipe on the opposite side alone", () => {
    const paired: IAutoMovieExpressionRecipe = {
      name: "paired",
      bases: [],
      channels: { browOuterUpLeft: 0.6, browOuterUpRight: 0.6 },
    };
    const counter: IAutoMovieExpressionRecipe = {
      name: "counter",
      bases: [],
      channels: { browDownLeft: 0.3, browDownRight: 0.3 },
    };
    const parts = AutoMovieMotionHumanFaceAct.asymmetry({
      target: paired, intensity: 1, side: "left", spillover: 0.1, counter, ...ENVELOPE,
    });
    const read = prepare(humanPerformer(location, "a", [visit([...parts])]));
    assert.ok(Math.abs(weight(read(2.5), "browDownRight")! - 0.3) < 1e-9);
    assert.equal(weight(read(2.5), "browDownLeft") ?? 0, 0);
  });
});
