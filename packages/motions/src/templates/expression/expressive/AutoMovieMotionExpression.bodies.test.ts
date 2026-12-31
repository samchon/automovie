import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { at } from "../../../internal/statement/at";
import type { IPlayedActs } from "../../../internal/test/staging/IPlayedActs";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertJoined } from "../../../internal/test/staging/assertJoined";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { gazeMiss } from "../../../internal/test/staging/gazeMiss";
import { placeGesturer } from "../../../internal/test/staging/placeGesturer";
import { playActs } from "../../../internal/test/staging/playActs";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionExpression } from "./AutoMovieMotionExpression";

useStageCompiler();

const BODIES = [{ ...placeGesturer("a"), fixed: true }];
const START = { from: STAGE_START, body: "a" } as const;
const EXACT: number = 1e-6;

type Played = Required<IPlayedActs>;

/** Values of one channel or joint at some seconds. */
const values = (played: Played, of: string, seconds: readonly number[], axis?: string): readonly number[] =>
  seconds.map((second) => played.value("a", of, second, axis));

/** Greatest change of a value between two samples of a hundredth of a second. */
const jump = (played: Played, of: string, seconds: number, axis?: string): number => {
  const all = values(played, of, Array.from({ length: Math.round(seconds * 100) + 1 }, (_, index) => index / 100), axis);
  return Math.max(...all.slice(1).map((value, index) => Math.abs(value - all[index]!)));
};

describe("Faces and blinks that a head plays", (): void => {
  const TIMES = { rises: 0.3, holds: 0.8, falls: 0.3 } as const;
  const show = (more: Partial<AutoMovieMotionExpression.IShow> = {}) => playActs({
    seconds: 1.6, bodies: BODIES,
    statements: [AutoMovieMotionExpression.show({
      ...START, ...TIMES, id: "smiles", intensity: 0.5,
      face: { shows: { mouthSmileLeft: 0.8 } }, ...more,
    })],
  });

  test("a face comes, stays and goes on the channels of the body, by half of its weights", (): void => {
    const played = show();
    for (const [moment, second] of Object.entries({ shown: 0.3, leaves: 1.1, gone: 1.4, end: 1.4 })) assertNear(played.second(`smiles/${moment}`), second, moment);
    const expected = [[0, 0], [0.3, 0.4], [0.7, 0.4], [1.1, 0.4], [1.4, 0], [1.6, 0]] as const;
    for (const [second, value] of expected) assertNear(played.value("a", "mouthSmileLeft", second), value, `the mouth at ${second} s`, EXACT);
    const [half] = values(played, "mouthSmileLeft", [0.15]);
    assert.ok(half! > 0.1 && half! < 0.3, `half way ${half}`);
    // A cubic between two rests goes at most half again as fast as an even way of 0.4 in 0.3 s.
    assert.ok(jump(played, "mouthSmileLeft", 1.6) <= 0.0201, "the mouth never jumps");
    // Nobody asked for the rest of the face.
    for (const other of ["mouthSmileRight", "cheekSquintLeft", "eyeBlinkLeft"]) assert.deepEqual(values(played, other, [0, 0.5, 1.2]), [0, 0, 0], other);
  });

  test("a face by its name shows the weights of its table on both sides", (): void => {
    const played = show({ face: "smile" });
    for (const [channel, weight] of [["mouthSmile", 0.56], ["cheekSquint", 0.49], ["eyeSquint", 0.34]] as const)
      for (const side of ["Left", "Right"]) assertNear(played.value("a", channel + side, 0.7), weight / 2, channel + side, EXACT);
  });

  test("a joint goes with the face, and what follows it lags behind it and lingers after it", (): void => {
    const played = show({
      face: {
        shows: { mouthSmileLeft: 0.8 }, turns: { "head.flexion": 6 },
        follow: { lag: 0.1, linger: 0.15, shows: { cheekSquintLeft: 0.6 } },
      },
    });
    assertNear(played.second("smiles/end"), 1.55, "the end waits for what follows");
    assertJoined(played, "a", ["head"], ["smiles/shown", "smiles/leaves", "smiles/gone", "smiles/end"]);
    for (const [second, degrees] of [[0, 0], [0.3, 6], [1.1, 6], [1.4, 0]] as const) assertNear(played.value("a", "head", second, "flexion"), degrees, `the head at ${second} s`, 1e-4);
    for (const [second, weight] of [[0, 0], [0.1, 0], [0.4, 0.3], [1.1, 0.3], [1.55, 0]] as const) assertNear(played.value("a", "cheekSquintLeft", second), weight, `the cheek at ${second} s`, EXACT);
    // The mouth is there while the cheek still comes, and it has gone while the cheek still goes.
    const [comes, goes] = values(played, "cheekSquintLeft", [0.3, 1.4]) as [number, number];
    assert.ok(comes > 0.05 && comes < 0.29, `the cheek comes ${comes}`);
    assert.ok(goes > 0.01 && goes < 0.29, `the cheek goes ${goes}`);
    assert.ok(jump(played, "cheekSquintLeft", 1.6) <= 0.0151 && jump(played, "head", 1.6, "flexion") <= 0.301, "nothing jumps");
  });

  test("the lids blink within the hold, and the eyes look at what they are given", (): void => {
    const target = { x: 0.6, y: 1.6, z: 2 };
    const played = show({ blinks: { at: 0.2, blinks: { count: 1, gap: 0.1, close: 0.08, dwell: 0.04, open: 0.1 } }, toward: worldAt(target) });
    for (const lid of ["eyeBlinkLeft", "eyeBlinkRight"])
      for (const [second, shut] of [[0.3, 0], [0.5, 0], [0.58, 1], [0.62, 1], [0.72, 0], [1.1, 0]] as const) assertNear(played.value("a", lid, second), shut, `${lid} at ${second} s`, EXACT);
    const off = (eye: string, second: number): number => gazeMiss(played, "a", eye, target, second);
    for (const eye of ["leftEye", "rightEye"]) {
      assert.ok(off(eye, 0) > 10, `${eye} looks elsewhere at first`);
      for (const second of [0.3, 0.7, 1.1]) assert.ok(off(eye, second) <= 1.5, `${eye} misses by ${off(eye, second)} degrees at ${second} s`);
    }
  });

  test("a blink tied to the release follows the hold when it lengthens", (): void => {
    for (const holds of [0.6, 0.8]) {
      const played = show({
        holds, blinks: { at: at("smiles/leaves", -0.3), blinks: { count: 1, gap: 0.08, close: 0.08, dwell: 0.04, open: 0.1 } },
      });
      const begin = played.second("smiles/way/blinks/begin");
      assertNear(begin, holds, "the blink starts 0.3 s before release");
      assertNear(played.second("smiles/way/blinks/end"), played.second("smiles/leaves"), "the gap ends at release");
      for (const lid of ["eyeBlinkLeft", "eyeBlinkRight"]) {
        assertNear(played.value("a", lid, begin + 0.1), 1, lid, EXACT);
        assertNear(played.value("a", lid, begin + 0.22), 0, lid, EXACT);
      }
    }
  });

  test("a face keeps its own hold when a blink has a slower clock", () => {
    const played = show({ blinks: { at: 0.1, blinks: { count: 1, close: 0.08, dwell: 0.04, open: 0.1, gap: 0.08, period: 0.6 } } });
    assertNear(played.second("smiles/way/blinks/begin"), 0.4, "blink within the hold", EXACT);
    assertNear(played.second("smiles/way/blinks/end"), 1, "doubled blink", EXACT);
    assertNear(played.second("smiles/leaves"), 1.1, "unchanged hold", EXACT);
    for (const lid of ["eyeBlinkLeft", "eyeBlinkRight"])
      for (const [second, shut] of [[0.4, 0], [0.56, 1], [0.64, 1], [0.84, 0], [1, 0]] as const)
        assertNear(played.value("a", lid, second), shut, `${lid} at ${second}`, EXACT);
  });

  test("interrupting a closing blink ends its voice while both lids are moving", () => {
    const second = 0.05;
    const blink = { ...START, id: "blink", blinks: { count: 2, close: 0.1, dwell: 0.1, open: 0.1, gap: 0.1 } };
    const play = (cut: boolean) => playActs({
      seconds: 1, bodies: BODIES,
      statements: [AutoMovieMotionExpression.blink({ ...blink, ...(cut ? { until: { ...STAGE_START, offset: second } } : {}) })],
    });
    const whole = play(false);
    const cut = play(true);
    const events = cut.motion.events.filter(({ statement }) => statement.path.at(-1) === "voice0");
    assert.deepEqual(events.map(({ kind, second: when }) => [kind, when]), [["begin", 0], ["end", second]]);
    for (const lid of ["eyeBlinkLeft", "eyeBlinkRight"]) {
      const index = cut.motion.bodies[0]!.rig.coordinates.findIndex(({ of }) => of === lid);
      assert.ok(index >= 0);
      const value = whole.value("a", lid, second);
      const speed = (whole.value("a", lid, second + 1e-6) - whole.value("a", lid, second - 1e-6)) / 2e-6;
      assert.ok(value > 0 && value < 1 && speed > 0);
      for (const side of ["left", "right"] as const) {
        const state = cut.reader.read({ second, side, rates: true }).bodies[0];
        assert.ok(state?.type === "present" && state.rates);
        assertNear(state.values[index]!, value, lid + " at cut from " + side, EXACT);
        assertNear(state.rates[index]!, speed, lid + " rate from " + side, EXACT);
      }
    }
  });

  test("lids blink as often as stated, each time after the gap", (): void => {
    const played = playActs({
      seconds: 1, bodies: BODIES,
      statements: [AutoMovieMotionExpression.blink({ ...START, id: "blinks", blinks: { count: 2, gap: 0.2, close: 0.08, dwell: 0.04, open: 0.1 } })],
    });
    assertNear(played.second("blinks/end"), 0.84, "two passes of 0.42 s");
    const edges = played.motion.events.filter(({ statement }) => statement.path.at(-1) === "voice0");
    assert.deepEqual(edges.map(({ kind, statement }) => [kind, statement.passes[0]]), [["begin", 0], ["end", 0], ["begin", 1], ["end", 1]]);
    assert.equal(edges[1]!.second, edges[2]!.second);
    assertNear(edges[1]!.second, 0.42, "the second pass begins as the first ends");
    for (const side of ["left", "right"] as const) {
      const state = played.reader.read({ second: edges[1]!.second, side, rates: true }).bodies[0];
      assert.ok(state?.type === "present" && state.rates);
      for (const lid of ["eyeBlinkLeft", "eyeBlinkRight"]) {
        const index = played.motion.bodies[0]!.rig.coordinates.findIndex(({ of }) => of === lid);
        assert.ok(index >= 0);
        assertNear(state.values[index]!, 0, `${lid} is open on the ${side}`, EXACT);
        assertNear(state.rates[index]!, 0, `${lid} rests on the ${side}`, EXACT);
      }
    }
    for (const lid of ["eyeBlinkLeft", "eyeBlinkRight"]) {
      for (const begun of [0, 0.42])
        for (const [second, shut] of [[0, 0], [0.08, 1], [0.12, 1], [0.22, 0], [0.32, 0]] as const) assertNear(played.value("a", lid, begun + second), shut, `${lid} ${second} s after ${begun} s`, EXACT);
      assertNear(played.value("a", lid, 1), 0, `${lid} stays open`, EXACT);
      // A cubic between two rests goes at most half again as fast as an even way of 1 in 0.08 s.
      assert.ok(jump(played, lid, 1) <= 0.1876, `${lid} never jumps`);
    }
  });

  test("postures come at their moments, and one that a posture does not name goes on across it", (): void => {
    const played = playActs({
      seconds: 1.2, bodies: BODIES,
      statements: [AutoMovieMotionExpression.play({
        ...START, id: "nods", pace: { type: "keyed" },
        keys: [
          { when: 0, shows: { mouthSmileLeft: 0, "head.flexion": 0 } },
          { when: 0.4, shows: { "head.flexion": 12 } },
          { when: at("nods/key1", 0.6), shows: { mouthSmileLeft: 0.5, "head.flexion": 0 } },
        ],
      })],
    });
    for (const [moment, second] of Object.entries({ key0: 0, key1: 0.4, key2: 1, end: 1 })) assertNear(played.second(`nods/${moment}`), second, moment);
    for (const [second, degrees] of [[0, 0], [0.4, 12], [1, 0]] as const) assertNear(played.value("a", "head", second, "flexion"), degrees, `the head at ${second} s`, 1e-4);
    const [, early, late, there] = values(played, "mouthSmileLeft", [0, 0.4, 0.7, 1]) as [number, number, number, number];
    assert.ok(early > 0 && early < late && late < there, `the mouth goes on: ${early}, ${late}, ${there}`);
    assertNear(there, 0.5, "the mouth arrives", EXACT);
    assertJoined(played, "a", ["head"], ["nods/key1", "nods/key2"]);
    const mouth = played.motion.bodies[0]!.rig.coordinates.findIndex(({ of }) => of === "mouthSmileLeft");
    assert.ok(mouth >= 0);
    for (const side of ["left", "right"] as const) {
      const state = played.reader.read({ second: played.second("nods/key1"), side, rates: true }).bodies[0];
      assert.ok(state?.type === "present" && state.rates);
      assert.ok(state.rates[mouth]! > 0, `the mouth moves through the head key on the ${side}`);
    }
    assert.ok(jump(played, "mouthSmileLeft", 1.2) <= 0.01 && jump(played, "head", 1.2, "flexion") <= 0.5, "nothing jumps");
  });
});
