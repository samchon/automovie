import { nclose } from "@automovie/config";
import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { pickUpCurveSpeed } from "./pickUpCurveSpeed";
import { preparePickUpExcursion } from "./preparePickUpExcursion";
import { preparePickUpRates } from "./preparePickUpRates";

const still: IAutoMovieMotionHumanPreparedCurve = {
  times: [0], degree: 0, width: 1, coefficients: [0],
};

test("the shorter outgoing flank bounds a repair, except at the terminal key", () => {
  const brief = preparePickUpExcursion(0, 1, 1.05);
  const terminal = preparePickUpExcursion(0, 1, 1);
  const degree: number = Math.PI / 180;
  assert.ok(brief.prepare("swivel", still)([degree]));
  assert.ok(brief.prepare("swivel", still)([-degree]));
  assert.equal(brief.prepare("twist", still)([degree * 20]), undefined);
  assert.ok(terminal.prepare("twist", still)([degree * 20]));
  const held = terminal.prepare("swivel", still)([degree]);
  assert.ok(held);
  assert.ok(nclose(pickUpCurveSpeed(held, 0, 1), 1.875 * degree, 1e-12));
  assert.equal(terminal.prepare("swivel", still)([Math.PI + degree]), undefined);
});

test("short repairs depend on displayed shoulder and elbow travel in both directions", () => {
  const check = preparePickUpRates(0, 1, 1.05, () => [0, 0, 0, 0, 0, 0], {
    position: still, rotation: still, swivel: still, twist: still,
  });
  for (const sign of [-1, 1]) {
    const rate = (t: number): number => sign * Math.max(0, t - 1);
    assert.ok(check((t) => [40 * rate(t), 0, 0, 0, 0, 0]));
    assert.ok(!check((t) => [240 * rate(t), 0, 0, 0, 0, 0]));
    assert.ok(!check((t) => [0, 0, 0, 500 * rate(t), 0, 0]));
  }
});

test("sub-frame corrections respect interior peaks on both flanks and preserve faster originals", () => {
  const curves = { position: still, rotation: still, swivel: still, twist: still };
  const duration: number = 0.03;
  function move(distance: number): (time: number) => number[] {
    return (time: number): number[] => {
      const u: number = 1 - Math.abs(time - duration) / duration;
      return [distance * u * u * u * (10 - 15 * u + 6 * u * u), 0, 0, 0, 0, 0];
    };
  }
  // Four units peak at 250/s, though the middle third averages only 232.1/s.
  const rise = preparePickUpRates(0, duration, duration, move(0), curves);
  assert.ok(!rise(move(4)));
  assert.ok(rise(move(3.7)));
  const fall = preparePickUpRates(0, duration, 2 * duration, move(0), curves);
  const returning = move(-4);
  assert.ok(!fall((time: number) => time <= duration ? [-4, 0, 0, 0, 0, 0] : returning(time)));
  const faster = preparePickUpRates(0, duration, duration, move(4), curves);
  assert.ok(faster(move(4)));
  assert.ok(!faster(move(4.01)));
  // The derivative 60u²(1-u)³ peaks at u = 2/5 between sample nodes.
  // With 3.4 units of travel its peak is 235.008/s.
  assert.ok(!rise((time: number) => {
    const u: number = time / duration;
    return [3.4 * u * u * u * (20 + u * (-45 + u * (36 - 10 * u))), 0, 0, 0, 0, 0];
  }));
});

test("a reversal at an authored key cannot hide inside a frame", () => {
  const key: number = 0.01;
  function moving(t: number): number[] {
    return [0, 0, 0, 0, 0, 800 * t];
  }
  const check = preparePickUpRates(0, 0.06, 0.06, moving, {
    position: still, rotation: still, swivel: { ...still, times: [key] }, twist: still,
  });
  assert.ok(check(moving));
  assert.ok(!check((t) => t === key ? [0, 0, 0, 0, 0, 9] : moving(t)));
  assert.ok(!check((t) => t === key ? undefined : moving(t)));
});

test("combined angular speed can exceed the limit even when the correction alone fits", () => {
  const turn = preparePickUpExcursion(0, 1, 1).prepare("twist", {
    times: [0, 1], degree: 1, width: 1, coefficients: [0, 12.48],
  });
  // The original rate is just under 716 degrees/s. The second trial brakes.
  assert.equal(turn([0.02]), undefined);
  assert.ok(turn([-0.02]));
});

test("a wrist repair respects the vector norm and the speed between knots", () => {
  // x = t, y = 3t² - 2t³. Speed peaks at (1, 1.5) halfway.
  const curve: IAutoMovieMotionHumanPreparedCurve = {
    times: [0, 1], degree: 3, width: 3,
    coefficients: [0, 1, 0, 0, 0, 0, 3, -2, 0, 0, 0, 0],
  };
  assert.ok(nclose(pickUpCurveSpeed(curve, 0, 1), Math.hypot(1, 1.5), 1e-12));
  assert.ok(nclose(pickUpCurveSpeed(curve, 0.75, 1), Math.hypot(1, 1.125), 1e-12));
  const move = preparePickUpExcursion(0, 1, 1).prepare("position", curve);
  assert.equal(move([0, 0.01, 0]), undefined);
  assert.ok(move([0, -0.01, 0]));
});
