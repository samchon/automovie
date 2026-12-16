import { nclose } from "@automovie/config";
import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareReadPreparedScalar } from "../prepared-track-sampling/prepareReadPreparedScalar";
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

test("a neighbouring summit shifts peak speed without moving the fitted key or endpoints", () => {
  for (const summit of [0.25, 0.75]) {
    const curve = preparePickUpExcursion(0, 0.5, 1, summit).prepare("twist", still)([0.25]);
    assert.ok(curve);
    const read = prepareReadPreparedScalar(curve);
    assert.ok(nclose(read(0.5), 0.25, 1e-12));
    assert.ok(read(summit) > 0.25);
    assert.ok(nclose(read(1), 0, 1e-12));
    assert.ok(nclose(read(0), 0, 1e-12));
  }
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
  assert.ok(nclose(faster.minimumDuration()!, 4 * 1.875 / 233, 1e-12));
  assert.equal(rise.minimumDuration(), duration);
  assert.ok(faster(move(4)));
  assert.ok(!faster(move(4.01)));
  // The derivative 60u²(1-u)³ peaks at u = 2/5 between sample nodes.
  // With 3.4 units of travel its peak is 235.008/s.
  assert.ok(!rise((time: number) => {
    const u: number = time / duration;
    return [3.4 * u * u * u * (20 + u * (-45 + u * (36 - 10 * u))), 0, 0, 0, 0, 0];
  }));
});

test("independent trials retry the failed secant while live and observed trials start at entry", () => {
  const check: ReturnType<typeof preparePickUpRates> = preparePickUpRates(0, 1, 1, (): number[] => [0], {
    position: still, rotation: still, swivel: still, twist: still,
  });
  const visits: number[] = [];
  function late(time: number): number[] {
    visits.push(time);
    return [time === 1 ? 20 : 0];
  }
  assert.equal(check(late, undefined, true), false);
  assert.ok(visits.length > 2);
  visits.length = 0;
  assert.equal(check(late, undefined, true), false);
  assert.equal(visits.length, 2);
  assert.equal(visits[1], 1);
  visits.length = 0;
  assert.equal(check((time: number): undefined => {
    visits.push(time);
    return undefined;
  }), false);
  assert.equal(visits.length, 1);
  assert.equal(visits[0], 0);
  visits.length = 0;
  let observed: boolean = false;
  type Probe = (time: number) => readonly number[] | undefined;
  assert.equal(check(late, (excess: (read: Probe) => number): void => {
    observed = true;
    assert.ok(excess((time: number): number[] => [time === 1 ? 20 : 0]) > 0);
    assert.equal(excess((): number[] => [0]), 0);
  }, true), false);
  assert.ok(observed);
  assert.equal(visits[0], 0);
  assert.ok(visits.length > 2);
  assert.equal(check((time: number): number[] => [time === 0 ? 20 : 0], undefined, true), false);
  visits.length = 0;
  assert.equal(check((time: number): number[] => {
    visits.push(time);
    return [0];
  }, undefined, true), true);
  assert.equal(visits.length, new Set(visits).size);
});

test("a repeated interior peak needs seven fresh samples and a changed path still checks every flank", () => {
  const check: ReturnType<typeof preparePickUpRates> = preparePickUpRates(0, 0.3, 0.33, (): number[] => [0], {
    position: still, rotation: still, swivel: still, twist: still,
  });
  let calls: number = 0;
  function closing(time: number): number[] {
    ++calls;
    const u: number = Math.max(0, (time - 0.3) / 0.03);
    return [4 * u * u * u * (10 - 15 * u + 6 * u * u)];
  }
  assert.equal(check(closing, undefined, true), false);
  assert.ok(calls > 7);
  calls = 0;
  assert.equal(check(closing, undefined, true), false);
  assert.equal(calls, 7);
  assert.equal(check((time: number): number[] => [time === 0 ? 20 : 0], undefined, true), false);
  assert.equal(check((): number[] => [0], undefined, true), true);
});

test("displayed wrist flexion and deviation obey both secant and peak rates", () => {
  const duration: number = 0.03;
  const check = preparePickUpRates(0, duration, duration, () => Array<number>(9).fill(0), {
    position: still, rotation: still, swivel: still, twist: still,
  });
  for (const [axis, limit] of [[6, 579], [7, 260]] as const) {
    function move(speed: number, smooth: boolean): (t: number) => number[] {
      return (t: number): number[] => {
        const values: number[] = Array<number>(9).fill(0);
        const u: number = t / duration;
        const share: number = smooth ? u * u * u * (10 - 15 * u + 6 * u * u) / 1.875 : u;
        values[axis] = duration * speed * share;
        return values;
      };
    }
    for (const smooth of [false, true]) {
      assert.ok(check(move(limit - 1, smooth)));
      let observed: boolean = false;
      assert.ok(!check(move(-limit - 1, smooth), (excess): void => {
        observed = true;
        assert.ok(excess(move(-limit - 1, smooth)) > 0);
        assert.ok(excess(move(-limit + 1, smooth)) <= 0);
      }));
      assert.ok(observed);
    }
  }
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

test("a rejected fit retains velocity constraints on both sides of the obstruction", () => {
  const check = preparePickUpRates(0, 0.5, 1, () => [0, 0], {
    position: still, rotation: still, swivel: still, twist: still,
  });
  function move(left: number, right: number): (t: number) => number[] {
    return (t: number): number[] => [left * Math.min(t, 0.5), right * Math.max(0, t - 0.5)];
  }
  let observed: boolean = false;
  assert.ok(!check(move(260, -280), (excess): void => {
    observed = true;
    assert.ok(excess(move(260, 0)) > 0);
    assert.ok(excess(move(0, -280)) > 0);
    assert.equal(excess(move(100, -100)), 0);
  }));
  assert.ok(observed);
});

test("combined angular speed can exceed the limit even when the correction alone fits", () => {
  const turn = preparePickUpExcursion(0, 1, 1).prepare("twist", {
    times: [0, 1], degree: 1, width: 1, coefficients: [0, 12.48],
  });
  // The original rate is just under 716 degrees/s. The second trial brakes.
  assert.equal(turn([0.02]), undefined);
  assert.ok(turn([-0.02]));
});

test("a correction can brake faster than the reach limit without exceeding it in playback", () => {
  const curve: IAutoMovieMotionHumanPreparedCurve = {
    times: [0, 1], degree: 1, width: 3, coefficients: [0, 0.385, 0, 0, 0, 0],
  };
  const excursion = preparePickUpExcursion(0, 0.2, 1);
  const move = excursion.prepare("position", curve);
  // Incoming speed reaches 0.385 - 1.875 * 0.066 / 0.2 = -0.23375.
  // The slower return pulse on the outgoing flank sets the joint peak.
  assert.ok(excursion.travel("position", curve) >= 0.066);
  const braked = move([-0.066, 0, 0]);
  assert.ok(braked);
  assert.ok(nclose(pickUpCurveSpeed(braked, 0, 1), 0.5396875, 1e-12));
  assert.equal(move([0.066, 0, 0]), undefined);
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
  let observed: boolean = false;
  assert.equal(move([0, 0.01, 0], (excess): void => {
    observed = true;
    assert.equal(excess(curve), 0);
    assert.ok(excess({ ...curve, degree: 1, coefficients: [0, 2, 0, 0, 0, 0] }) > 0);
  }), undefined);
  assert.ok(observed);
  assert.ok(move([0, -0.01, 0]));
});
