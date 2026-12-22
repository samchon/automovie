import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { IAutoMovieCompilerLocation } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanCoSpeech as CoSpeech } from "../../../../index";
import {
  actingAt, actingDuring, actingMoves, actingOrder, actingPast, actingRises,
} from "../../../../executable/cases/feature/actingCase";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { motionSession } from "../../../../internal/test/motions/humanPerformance";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";

const session = motionSession.file();
const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanCoSpeech.test.ts",
  line: 15,
  column: 53,
};
const BODIES = ["m-average", "f-small"] as const;
const SITE = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;

/** An open hand held level ahead of the chest, its palm up. */
const OFFERED: CoSpeech.IPlace = {
  out: 0.6, up: -0.3, ahead: 1, fingers: { x: 0, y: 0, z: 1 }, palm: { x: 0, y: 1, z: 0 },
};

/** Every finding of a staged gesture played twice. */
function findings(
  name: string,
  staged: CoSpeech.IStaged,
  promises: readonly IMotionFeaturePromise[],
  body: (typeof BODIES)[number] = "m-average",
): string[] {
  return playHumanOperand({
    name, location, promises,
    performers: [{ subject: "a", body }],
    phases: staged.clock,
    declare: () => staged.operations,
  }, session);
}

describe("AutoMovieMotionHumanCoSpeech", () => {
  test("a phrase goes from one place to the next without a rest between, on both bodies, and home after the last", () => {
    for (const body of BODIES)
      assert.deepEqual(findings(`phrase-${body}`, CoSpeech.phrase({
        beats: [
          { name: "offer", hands: [{ side: "right", at: OFFERED }], approach: 0.5 },
          { name: "aside", hands: [{ side: "right", at: { ...OFFERED, out: 1.6 } }], approach: 0.4, hold: 0.3 },
        ],
        retract: 0.5,
      }), [
        actingOrder("offer", "aside", "asideLeave"),
        actingPast("palmRight", "above", "handBackRight", actingAt("offer", "aside"), 0.01),
        // One shoulder half-width farther to the performer's right, on the same level.
        {
          type: "travel", along: { x: -1, y: 0, z: 0 }, point: { type: "region", region: "palmRight" },
          from: { type: "event", subject: "a", action: "act", event: "offer" },
          to: { type: "event", subject: "a", action: "act", event: "aside" }, minimum: 0.1,
        },
        actingRises("palmRight", "offer", "aside", { minimum: -SITE, maximum: SITE }),
        actingMoves("palmRight", "aside", "asideLeave", { maximum: SITE }),
        actingMoves("palmRight", "start", "end", { maximum: SITE }),
      ], body), [], body);
  });

  test("beats fall onto as many stresses as asked, and the hand stays at the last one for the hold", () => {
    for (const body of BODIES)
      assert.deepEqual(findings(`beat-${body}`, CoSpeech.beat({
        hands: [{ side: "left", ...CoSpeech.BEATS.tap }],
        count: 3, strike: 0.15, rise: 0.3, approach: 0.5, hold: 0.4, retract: 0.5,
      }), [
        actingOrder("raised1", "beat1", "raised2", "beat2", "raised3", "beat3", "beat3Leave"),
        ...[1, 2, 3].map((i) => actingRises("palmLeft", `raised${i}`, `beat${i}`, { maximum: -0.025 })),
        actingMoves("palmLeft", "beat3", "beat3Leave", { maximum: SITE }),
        // The other hand hangs where it hung.
        actingMoves("palmRight", "start", "beat3", { maximum: SITE }),
      ], body), [], body);
  });

  test("a place lies on the side of the hand that acts, and turns the palm as stated", () => {
    for (const [side, palm, back, way] of [
      ["left", "palmLeft", "handBackLeft", "left"], ["right", "palmRight", "handBackRight", "right"],
    ] as const)
      assert.deepEqual(findings(`place-${side}`, CoSpeech.phrase({
        beats: [{ name: "shown", hands: [{ side, at: CoSpeech.place(side, OFFERED) }], approach: 0.5, hold: 0.3 }],
        retract: 0.5,
      }), [
        actingPast(palm, way, "sternum", actingDuring("shown", "shownLeave"), 0.05),
        actingPast(palm, "ahead", "sternum", actingDuring("shown", "shownLeave"), 0.05),
        actingPast(palm, "above", back, actingDuring("shown", "shownLeave"), 0.01),
      ]), [], side);
  });

  test("a place past the arm is refused on its target", () => {
    assert.deepEqual(findings("place-past-the-arm", CoSpeech.phrase({
      beats: [{ name: "shown", hands: [{ side: "right", at: { ...OFFERED, ahead: 6 } }], approach: 0.5, hold: 0.3 }],
      retract: 0.5,
    }), [{ type: "refuse", axis: "target" }]), []);
  });
});
