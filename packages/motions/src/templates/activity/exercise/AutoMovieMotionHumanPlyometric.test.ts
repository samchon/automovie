import type { IAutoMovieMotionFrameTargetSite } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readExercise } from "../../../internal/test/motions/readExercise";
import { AutoMovieMotionHumanPlyometric as Plyometric } from "./AutoMovieMotionHumanPlyometric";

const SET = {
  count: 2, pause: 0.5, flight: 0.45, absorb: 0.3, recover: 0.6,
  tempo: { eccentricDuration: 0.5, bottomPauseDuration: 0, concentricDuration: 0.3 },
} as const;
const BOX: IAutoMovieMotionFrameTargetSite = { type: "site", entity: "box", site: "surface" };

describe("AutoMovieMotionHumanPlyometric", () => {
  test("every jump flies off both feet for its seconds and lands on both", () => {
    for (const play of [
      Plyometric.tuckJump(SET), Plyometric.broadJump({ ...SET, distance: 1.5 }),
      Plyometric.boxJump({ ...SET, side: "left", step: 0.7, lift: 0.05, box: BOX }),
    ]) {
      const set = readExercise(play);
      for (const n of [1, 2]) {
        assert.deepEqual(set.bears(`eccentricStart${n}`, `takeoff${n}`), ["left foot", "right foot"]);
        assert.deepEqual(set.bears(`takeoff${n}`, `landed${n}`), []);
        assert.deepEqual(set.bears(`landed${n}`, `absorbed${n}`), ["left foot", "right foot"]);
        assert.ok(Math.abs(set.seconds(`landed${n}`) - set.seconds(`takeoff${n}`) - 0.45) < 1e-9);
      }
    }
  });

  test("a box jump steps down with the stated foot while the other carries the body", () => {
    for (const [side, last] of [["left", "right"], ["right", "left"]] as const) {
      const set = readExercise(Plyometric.boxJump({ ...SET, side, step: 0.7, lift: 0.05, box: BOX }));
      assert.deepEqual(set.bears("stepDown1", "stepIn1"), [`${last} foot`]);
      assert.deepEqual(set.bears("stepIn1", "top1"), [`${side} foot`]);
      assert.equal(set.bears("top1", "eccentricStart2").length, 2);
    }
  });

  test("each broad jump goes on from where the last one landed", () => {
    const set = readExercise(Plyometric.broadJump({ ...SET, distance: 1.5 }));
    const landings = set.contacts.filter(({ effector, target }) => effector.type === "foot" && effector.side === "left" && target !== undefined);
    assert.deepEqual(landings.map(({ start, target }) => [
      start, target !== undefined && "type" in target && target.type === "proportional" ? target.z?.metres : null,
    ]), [["landed1", 1.5], ["landed2", 3]]);
  });
});
