import type {
  IAutoMovieExpressionRecipe,
  IAutoMovieMotionFacialMixPolicy,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartExpression,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
  IAutoMovieMotionSample,
  IAutoMovieMotionSpeechLine,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { here } from "../../../../internal/test/here";
import { heldPose, humanPerformer, motionSession, readPerformance } from "../../../../internal/test/motions/humanPerformance";
import { unlikeHumans } from "../../../../internal/test/motions/unlikeHumans";
import { AutoMovieMotionHumanPose } from "../pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanFaceExpression } from "./AutoMovieMotionHumanFaceExpression";

const location = here();

const smile: IAutoMovieExpressionRecipe = {
  name: "smile",
  bases: [{ type: "preset", preset: "happy", weight: 0.8 }],
  channels: {},
};

/** Four phases of one second: at ease, rising, shown and leaving. */
function visit(operations: readonly IAutoMovieMotionHumanOperand[]): IAutoMovieMotionHumanPlay {
  return {
    name: "visit",
    law: {
      type: "human", timing: { type: "input" }, base: { type: "entered", props: {} },
      parts: [{ type: "inputs", name: "operations", over: ["base"] }], policy: {},
    },
    binding: {
      timing: { phases: ["ease", "rise", "show", "leave"].map((name) => ({ name, length: 1, fixed: true })) },
      groups: { operations },
    },
  };
}

const shown: IAutoMovieMotionHumanPartExpression<string> = AutoMovieMotionHumanFaceExpression.expression({
  face: { type: "envelope", target: smile, onset: "rise", hold: "show", offset: "leave", end: "end" },
});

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

describe("AutoMovieMotionHumanFaceExpression", () => {
  test("a face without a movement of the body shows its expression on the action's instants", () => {
    const read = prepare(humanPerformer(location, "a", [visit([shown])]));
    assert.equal(weight(read(0.5), "mouthSmileLeft"), 0);
    assert.ok(Math.abs(weight(read(1.5), "mouthSmileLeft")! - 0.4) < 1e-9);
    assert.equal(weight(read(2.5), "mouthSmileLeft"), 0.8);
    assert.ok(Math.abs(weight(read(3.5), "mouthSmileLeft")! - 0.4) < 1e-9);
    assert.equal(weight(read(4), "mouthSmileLeft"), 0);
  });

  test("the body moves alike with and without the face", () => {
    const nod = AutoMovieMotionHumanPose.add<string>({
      angles: { head: [12, 0, 0] }, start: "rise", end: "end",
      rise: { start: "rise", end: "show" }, fall: { start: "leave", end: "end" },
    });
    const both = prepare(humanPerformer(location, "a", [visit([shown, nod])]));
    const body = prepare(humanPerformer(location, "a", [visit([nod])]));
    for (const second of [0, 1.25, 2, 3.4]) {
      assert.deepEqual(both(second).pose, body(second).pose);
      assert.equal(body(second).expression, null);
    }
    assert.equal(weight(both(2), "mouthSmileRight"), 0.8);
  });

  test("a performer whose actions show nothing carries no expression", () => {
    const prepared = motionSession().motion.author.prepare(performance(humanPerformer(location, "a", [heldPose("hold", 1)])));
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    assert.equal(readPerformance(prepared.value, 0.5).performers[0]!.motion?.expression ?? null, null);
  });

  test("living eyes blink over a still body, alike in every take of one seed", () => {
    const still: IAutoMovieMotionPerformance.IPerformer = {
      ...humanPerformer(location, "a", [heldPose("hold", 30)]), seed: 7, layers: [{ type: "eyes", blinkRate: 20 }],
    };
    const seconds: readonly number[] = Array.from({ length: 1500 }, (_, i) => i / 50);
    const first = prepare(still);
    const closure: readonly number[] = seconds.map((second) => weight(first(second), "eyeBlinkLeft")!);
    let blinks: number = 0;
    for (const [i, value] of closure.entries()) if (value > 0.5 && !(closure[i - 1]! > 0.5)) ++blinks;
    assert.ok(blinks >= 4 && blinks <= 20, `${blinks} blinks in 30 s`);
    const second = prepare(still);
    assert.deepEqual(seconds.map((at) => weight(second(at), "eyeBlinkRight")), closure);
  });

  test("two expressions that claim one channel at once are named in the finding", () => {
    const prepared = motionSession().motion.author.prepare(performance(humanPerformer(location, "a", [visit([
      shown,
      AutoMovieMotionHumanFaceExpression.expression({ face: { type: "envelope",
        target: { name: "smirk", bases: [], channels: { mouthSmileLeft: 0.3 } },
        onset: "rise", hold: "show", offset: "leave", end: "end" } }),
    ])])));
    if (prepared.success) assert.fail("Both expressions were admitted.");
    const finding = prepared.errors.find((error) => error.domain === "compiler" && error.producer === "motion.face");
    assert.ok(finding, JSON.stringify(prepared.errors));
    assert.match(finding.reason, /mouthSmileLeft/);
  });

  test("a line opens the mouth of its speaker beside a smile, and the other nods on its word", () => {
    const line: IAutoMovieMotionSpeechLine = {
      line: "papa", fps: 20,
      ranges: [
        { viseme: "PP", startFrame: 0, endFrame: 4 },
        { viseme: "aa", startFrame: 4, endFrame: 16 },
        { viseme: "sil", startFrame: 16, endFrame: 20 },
      ],
      words: [{ text: "papa", startFrame: 0, endFrame: 16, stress: { frame: 10, strength: 1 } }],
      phrases: [{ startFrame: 0, endFrame: 16, ending: "level" }],
    };
    const nod = heldPose("nod", 1);
    const listener: IAutoMovieMotionPerformance.IPerformer = humanPerformer(location, "b", [nod]);
    function compile(
      face?: IAutoMovieMotionFacialMixPolicy,
    ): ReturnType<ReturnType<typeof motionSession>["motion"]["author"]["prepare"]> {
      const talk = visit([shown, { type: "speak", props: { start: "show", speech: line } }]);
      return motionSession().motion.author.prepare({
        type: "performance", id: "talk", location,
        performers: [
          { ...humanPerformer(location, "a", [talk]), ...(face ? { face } : {}) },
          { ...listener, actions: listener.actions.map((action) => ({
            ...action, at: { type: "speech", performer: "a", line: "papa", anchor: "stress" },
          })) },
        ],
      });
    }
    const prepared = compile({ speechMouthAuthority: 1, emotionCarryThrough: 0.5, blendMode: "additive" });
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    assert.ok(Math.abs(prepared.value.actions.find((action) => action.performer === "b")!.interval.start - 2.5) < 1e-9);
    const speaker = (second: number): IAutoMovieMotionSample =>
      readPerformance(prepared.value, second).performers.find(({ id }) => id === "a")!.motion!;
    // A second before the line its first sound has all but no pull on the mouth.
    assert.ok(speaker(1).visemes!.sil! > 1 - 1e-9);
    assert.ok(speaker(2.1).visemes!.PP! > 0.9);
    assert.ok(speaker(2.5).visemes!.aa! > 0.9);
    assert.ok(weight(speaker(2.5), "mouthSmileLeft")! > 0);
    // Without a policy nothing says how the smile and the vowel share the mouth.
    const mute = compile();
    assert.ok(!mute.success);
    assert.ok(mute.errors.some((error) => error.domain === "compiler" && error.producer === "motion.face"), JSON.stringify(mute.errors));
  });

  test("composeFace nests the recipes and leaves the sum to the compiler", () => {
    const wink: IAutoMovieExpressionRecipe = { name: "wink", bases: [], channels: { eyeBlinkLeft: 1 } };
    assert.deepEqual(AutoMovieMotionHumanFaceExpression.composeFace({
      name: "tease", recipes: [{ recipe: smile, weight: 0.5 }, { recipe: wink, weight: 1 }],
    }), {
      name: "tease",
      bases: [{ type: "recipe", recipe: smile, weight: 0.5 }, { type: "recipe", recipe: wink, weight: 1 }],
      channels: {},
    });
  });

  test("composed recipes add up channel by channel on any face, stop at 1, and are named inside in a conflict", () => {
    const lift: IAutoMovieExpressionRecipe = { name: "lift", bases: [], channels: { mouthSmileLeft: 0.5, browInnerUp: 0.4 } };
    const composed = (share: number): IAutoMovieMotionHumanPartExpression<string> => AutoMovieMotionHumanFaceExpression.expression({
      face: {
        type: "envelope", onset: "rise", hold: "show", offset: "leave", end: "end",
        target: AutoMovieMotionHumanFaceExpression.composeFace({
          name: "tease", recipes: [{ recipe: smile, weight: share }, { recipe: lift, weight: 1 }],
        }),
      },
    });
    for (const [person, body] of unlikeHumans.BODIES) {
      // Half the smile is 0.4 of its corner of the mouth, a whole one 0.8.
      for (const [share, left] of [[0.5, 0.9], [1, 1]] as const) {
        const read = prepare(unlikeHumans.performer(body)(location, "a", [visit([composed(share)])]));
        for (const second of [2.5, 1, 2.5]) {
          const height = second === 1 ? 0 : 1;
          assert.ok(Math.abs(weight(read(second), "mouthSmileLeft")! - left * height) < 1e-9, person);
          assert.ok(Math.abs(weight(read(second), "mouthSmileRight")! - 0.8 * share * height) < 1e-9, person);
          assert.ok(Math.abs(weight(read(second), "browInnerUp")! - 0.4 * height) < 1e-9, person);
        }
      }
      const both = motionSession().motion.author.prepare(performance(unlikeHumans.performer(body)(location, "a", [visit([
        composed(1),
        AutoMovieMotionHumanFaceExpression.expression({ face: { type: "envelope",
          target: { name: "frown", bases: [], channels: { browInnerUp: 0.3 } },
          onset: "rise", hold: "show", offset: "leave", end: "end" } }),
      ])])));
      if (both.success) assert.fail("Both expressions were admitted.");
      assert.ok(both.errors.some((error) => /browInnerUp/.test(error.reason)), JSON.stringify(both.errors));
    }
  });
});
