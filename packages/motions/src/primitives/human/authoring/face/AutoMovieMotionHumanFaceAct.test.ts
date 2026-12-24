import type {
  IAutoMovieExpressionRecipe,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
  IAutoMovieMotionSample,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { here } from "../../../../internal/test/here";
import { motionSession, readPerformance } from "../../../../internal/test/motions/humanPerformance";
import { unlikeHumans } from "../../../../internal/test/motions/unlikeHumans";
import { AutoMovieMotionHumanPose } from "../pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanFaceAct } from "./AutoMovieMotionHumanFaceAct";

const location = here();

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
): IAutoMovieMotionHumanPlay {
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

/** The flexion of the head on the neck away from where it began, degrees. */
function nod(sample: IAutoMovieMotionSample, rest: IAutoMovieMotionSample): number {
  const flexion = (at: IAutoMovieMotionSample): number =>
    at.pose!.joints.find(({ bone }) => bone === "head")?.flexion ?? 0;
  return flexion(sample) - flexion(rest);
}

function weight(sample: IAutoMovieMotionSample, channel: string): number | undefined {
  return sample.expression?.blendshapes?.find((item) => item.channel === channel)?.weight;
}

describe.each(unlikeHumans.BODIES)("AutoMovieMotionHumanFaceAct on %s", (_name, body) => {
  const humanPerformer = unlikeHumans.performer(body);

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

  test("a trace is stronger on its leading side and takes authored weights", () => {
    const strongest = (channels: IAutoMovieExpressionRecipe["channels"], side: "Left" | "Right"): number =>
      Math.max(0, ...Object.entries(channels).filter(([name]) => name.endsWith(side)).map(([, value]) => value));
    for (const [affect, shape] of Object.entries(AutoMovieMotionHumanFaceAct.MICRO_AFFECTS) as [
      AutoMovieMotionHumanFaceAct.MicroAffect, AutoMovieMotionHumanFaceAct.IMicroTrace][]) {
      const { channels } = AutoMovieMotionHumanFaceAct.microTrace(affect, "right");
      assert.ok(strongest(channels, "Right") > 1.1 * strongest(channels, "Left"), affect);
      assert.ok(Object.keys(shape.leading).length > 0, affect);
    }
    const own = AutoMovieMotionHumanFaceAct.microTrace("anger", "left", {
      leading: { browDown: 0.2 }, following: { browDown: 0.1 }, central: { jawOpen: 0.05 },
    });
    const read = prepare(humanPerformer(location, "a", [visit([
      AutoMovieMotionHumanFaceAct.express({ target: own, intensity: 1, ...ENVELOPE }),
    ])]));
    assert.ok(Math.abs(weight(read(2.5), "browDownLeft")! - 0.2) < 1e-9);
    assert.ok(Math.abs(weight(read(2.5), "browDownRight")! - 0.1) < 1e-9);
    assert.ok(Math.abs(weight(read(2.5), "jawOpen")! - 0.05) < 1e-9);
  });

  test("pass takes any number of faces, at their shares, on the sides and regions it is given", () => {
    const whistle = (mouthPucker: number, cheekPuff: number): IAutoMovieExpressionRecipe =>
      ({ name: "whistle", bases: [], channels: { mouthPucker, cheekPuff, browOuterUpLeft: 0.4, browOuterUpRight: 0.4 } });
    const rows = [
      [0, whistle(0.8, 0.1)], [1, whistle(0.8, 0.1)], [0.5, whistle(0.6, 0.3)], [1, whistle(0.9, 0.2)],
      [1, whistle(0.7, 0.4)], [0.5, whistle(0.8, 0.1)], [1, whistle(0.6, 0.1)], [0, whistle(0.6, 0.1)],
    ] as const;
    for (const count of [3, 8]) {
      const taken: readonly (readonly [number, IAutoMovieExpressionRecipe])[] = count === 8 ? rows : [rows[0], rows[3], rows[7]];
      const read = prepare(humanPerformer(location, "a", [visit([AutoMovieMotionHumanFaceAct.pass({
        keys: taken.map(([share, recipe], i) => ({ time: `k${i}`, recipe, weight: share })), intensity: 0.5,
      })], [...taken.map((_, i) => `k${i}`), "tail"])]));
      for (const [i, [share, recipe]] of taken.entries())
        for (const channel of ["mouthPucker", "cheekPuff"] as const)
          assert.ok(Math.abs((weight(read(i), channel) ?? 0) - 0.5 * share * recipe.channels[channel]!) < 1e-6, `key ${i} ${channel}`);
    }
    const part = prepare(humanPerformer(location, "a", [visit([AutoMovieMotionHumanFaceAct.pass({
      keys: [0, 1, 0].map((share, i) => ({ time: `k${i}`, recipe: rows[1][1], weight: share })), intensity: 1,
      mask: ["upperFace"], asymmetry: { left: 0, right: -1 },
    })], ["k0", "k1", "k2", "tail"])]));
    assert.ok(Math.abs(weight(part(1), "browOuterUpLeft")! - 0.4) < 1e-6, "the leading brow");
    assert.equal(weight(part(1), "browOuterUpRight") ?? 0, 0, "the other brow");
    assert.equal(weight(part(1), "mouthPucker") ?? 0, 0, "the masked mouth");
    const backwards = motionSession().motion.author.prepare(performance(humanPerformer(location, "a", [visit([
      AutoMovieMotionHumanFaceAct.pass({
        keys: ["k1", "k0"].map((time) => ({ time, recipe: rows[1][1], weight: 0 })), intensity: 1,
      }),
    ], ["k0", "k1", "tail"])])));
    assert.ok(!backwards.success, "keys that run backwards are refused");
  });

  describe("oralHabit", () => {
    const five = ["k0", "k1", "k2", "k3", "k4"] as const;
    const six = [...five, "k5"] as const;
    const seven = [...six, "k6"] as const;
    /** The face at each key; every key is a second after the one before. */
    const keyed = (
      props: AutoMovieMotionHumanFaceAct.IOralHabit<string>,
    ): (second: number) => IAutoMovieMotionSample => prepare(humanPerformer(location, "a", [
      visit([...AutoMovieMotionHumanFaceAct.oralHabit<string>(props)], [...props.times, "tail"]),
    ]));

    test("passes through the stages of each kind, scaled by its share", () => {
      const habits: readonly AutoMovieMotionHumanFaceAct.IOralHabit<string>[] = [
        { kind: "lipBite", times: six, intensity: 0.5 },
        { kind: "lipPurse", times: ["k0", "k1", "k2", "k3"], intensity: 0.5 },
        { kind: "lipLick", times: seven, intensity: 0.5, direction: "leftToRight" },
        { kind: "jawClench", times: five, intensity: 0.5 },
        { kind: "gulp", times: five, intensity: 0.5 },
        { kind: "cheekPuff", times: five, intensity: 0.5 },
      ];
      for (const habit of habits) {
        const read = keyed(habit);
        AutoMovieMotionHumanFaceAct.ORAL_HABITS[habit.kind].forEach(({ recipe, weight: share }, key) => {
          for (const [channel, full] of Object.entries(recipe.channels))
            assert.ok(Math.abs((weight(read(key), channel) ?? 0) - 0.5 * share * full) < 1e-6,
              `${habit.kind} key ${key} ${channel}: ${weight(read(key), channel)}`);
        });
      }
    });

    test("shows authored stages in place of its own", () => {
      const puff = (cheekPuff: number): AutoMovieMotionHumanFaceAct.IOralHabitStage => ({
        recipe: { name: "puff", bases: [], channels: { cheekPuff } }, weight: cheekPuff === 0 ? 0 : 1,
      });
      const read = keyed({
        kind: "cheekPuff", times: five, intensity: 1, stages: [puff(0), puff(0.2), puff(0.6), puff(0.1), puff(0)],
      });
      for (const [key, full] of [0, 0.2, 0.6, 0.1, 0].entries())
        assert.ok(Math.abs((weight(read(key), "cheekPuff") ?? 0) - full) < 1e-6, `key ${key}`);
      assert.equal(weight(read(2), "mouthPressLeft") ?? 0, 0);
    });

    test("a bite presses the lips on its side and a lick turns with its direction", () => {
      for (const side of ["left", "right"] as const) {
        const read = keyed({ kind: "lipBite", times: six, intensity: 1, side });
        const [near, far] = side === "left" ? ["mouthPressLeft", "mouthPressRight"] : ["mouthPressRight", "mouthPressLeft"];
        assert.ok(Math.abs(weight(read(2), near)! - 0.3) < 1e-6 && (weight(read(2), far) ?? 0) === 0, side);
        assert.ok(Math.abs(weight(read(2), "lipBiteLower")! - 0.8) < 1e-6, side);
      }
      const back = keyed({ kind: "lipLick", times: seven, intensity: 1, direction: "rightToLeft" });
      assert.ok(weight(back(2), "tongueTipRight")! > 0.5 && (weight(back(2), "tongueTipLeft") ?? 0) === 0);
      assert.ok(weight(back(3), "tongueTipLeft")! > 0.5 && (weight(back(3), "tongueTipRight") ?? 0) === 0);
    });

    test("a gulp nods by its dip and its share and comes back", () => {
      for (const [dip, intensity, expected] of [[undefined, 1, 3], [undefined, 0.5, 1.5], [6, 1, 6]] as const) {
        const read = keyed({ kind: "gulp", times: five, intensity, ...(dip === undefined ? {} : { dip }) });
        assert.ok(Math.abs(nod(read(2), read(0)) - expected) < 0.05, `${nod(read(2), read(0))} degrees`);
        assert.ok(Math.abs(nod(read(4), read(0))) < 0.05, "the head stays down");
      }
    });
  });

  test("asymmetry keeps the leading side whole and departs from it on the opposite", () => {
    const paired: IAutoMovieExpressionRecipe = {
      name: "paired",
      bases: [],
      channels: { mouthSmileLeft: 0.4, mouthSmileRight: 0.4 },
    };
    for (const side of ["left", "right"] as const) {
      const parts = AutoMovieMotionHumanFaceAct.asymmetry({
        target: paired, intensity: 1, side, opposite: -0.8, ...ENVELOPE,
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
      target: paired, intensity: 1, side: "left", opposite: -0.9, counter, ...ENVELOPE,
    });
    const read = prepare(humanPerformer(location, "a", [visit([...parts])]));
    assert.ok(Math.abs(weight(read(2.5), "browDownRight")! - 0.3) < 1e-9);
    assert.equal(weight(read(2.5), "browDownLeft") ?? 0, 0);
  });
});
