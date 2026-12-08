import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { HUMAN_KNOT_TIMING_MAX_SEG_LENGTH } from "./HUMAN_KNOT_TIMING_MAX_SEG_LENGTH";
import { HUMAN_KNOT_TIMING_MIN_NB_POINTS } from "./HUMAN_KNOT_TIMING_MIN_NB_POINTS";
import { parametrizeHumanKnotsPropose } from "./parametrizeHumanKnotsPropose";

describe("parametrizeHumanKnotsPropose", () => {
  test("refines high-curvature intervals more densely than flat ones while enforcing max segment length and minimum grid count", () => {
    const straight = parametrizeHumanKnotsPropose(
      [0, 1],
      (s: number) => ({
        position: [s],
        velocity: [1],
        acceleration: [0],
        jerk: [0],
      }),
      1e-3,
    );
    assert.ok(straight.length >= HUMAN_KNOT_TIMING_MIN_NB_POINTS);
    assert.equal(straight[0], 0);
    assert.equal(straight.at(-1), 1);
    for (let i: number = 0; i + 1 < straight.length; ++i) {
      assert.ok(straight[i + 1]! > straight[i]!);
      assert.ok(straight[i + 1]! - straight[i]! <= HUMAN_KNOT_TIMING_MAX_SEG_LENGTH + 1e-12);
    }

    // High acceleration localized on [0, 0.5] produces finer knots in the first half than [0.5, 1].
    const curved = parametrizeHumanKnotsPropose(
      [0, 1],
      (s: number) => ({
        position: [s],
        velocity: [1],
        acceleration: [s < 0.5 ? 200 : 0],
        jerk: [0],
      }),
      1e-3,
    );
    const leftHalf: number = curved.filter((s: number) => s < 0.5).length;
    const rightHalf: number = curved.filter((s: number) => s > 0.5).length;
    assert.ok(leftHalf > rightHalf);
  });
});
