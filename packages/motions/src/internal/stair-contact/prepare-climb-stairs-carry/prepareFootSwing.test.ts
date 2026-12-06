import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanSupportCarry } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { prepareFootSwing } from "./prepareFootSwing";

const IDENTITY = AutoMovieEngineQuaternion.identity();

function shiftCarry(dx: number): IAutoMovieMotionHumanSupportCarry.ICarry {
  return {
    point: (p) => ({ x: p.x + dx, y: p.y, z: p.z }),
    turn: IDENTITY,
    yaw: 0,
  };
}

describe("prepare-climb-stairs-carry/prepareFootSwing", () => {
  test("blends from before carry to next carry on minimum-jerk progress across [before.end, next.start]", () => {
    const before = { start: 0, end: 0.2, onProp: true, carry: () => shiftCarry(0) };
    const next = { start: 0.6, end: 1.0, onProp: true, carry: () => shiftCarry(2) };
    const swing = prepareFootSwing(before, next);
    const origin = { x: 0, y: 0, z: 0 };
    const now = shiftCarry(0);

    // At ratio = 0.2 (start of swing): shift 0; at 0.4 (midpoint, ease(0.5) = 0.5): shift 1; at 0.6: shift 2.
    assert.ok(Math.abs(swing(0.2, origin, now).point(origin).x - 0) < 1e-12);
    assert.ok(Math.abs(swing(0.4, origin, now).point(origin).x - 1) < 1e-12);
    assert.ok(Math.abs(swing(0.6, origin, now).point(origin).x - 2) < 1e-12);
    assert.ok(Math.abs(swing(0.8, origin, now).point(origin).x - 2) < 1e-12);
  });
});
