import { nclose } from "@automovie/config";
import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsApparatusOperations as Apparatus } from "../../operations/AutoMoviePhysicsApparatusOperations";

const mass: number = 60;

/** Point masses on a massless body, each at a distance and an angle that move. */
function body(points: readonly { distance: (t: number) => number; angle: (t: number) => number }[]) {
  const h: number = 1e-6;
  return (second: number) => {
    let inertia: number = 0, momentum: number = 0, along: number = 0, across: number = 0;
    for (const { distance, angle } of points) {
      const share: number = mass / points.length;
      const r: number = distance(second), a: number = angle(second);
      inertia += share * r * r;
      momentum += (share * r * r * (angle(second + h) - angle(second - h))) / (2 * h);
      along += share * r * Math.cos(a);
      across += share * r * Math.sin(a);
    }
    return { inertia, momentum, moment: Math.hypot(along, across), bearing: Math.atan2(across, along) };
  };
}

function solve(props: Parameters<typeof Apparatus.prepareShapedPendulum>[0]) {
  const swing = Apparatus.prepareShapedPendulum(props);
  assert.ok(swing.success);
  return swing.value;
}

test("a body that keeps its shape swings as the exact pendulum of its length", () => {
  const shape = body([{ distance: () => 0.8, angle: () => 0.2 }, { distance: () => 1.3, angle: () => -0.1 }]);
  const { inertia, moment, bearing } = shape(0);
  for (const [angle, rate] of [[1, 0], [-0.4, 2], [0.2, 7]] as const) {
    const swing = solve({ start: 2, end: 6, angle, rate, knots: [], shape });
    const exact = Apparatus.preparePendulum({ length: inertia / moment, angle: angle + bearing, rate })!;
    for (const second of [0, 0.7, 2.1, 4]) {
      const state = swing.at(2 + second, false), expected = exact.at(second);
      assert.ok(nclose(state.angle + bearing, expected.angle, 1e-5) && nclose(state.rate, expected.rate, 1e-5));
    }
    assert.ok(swing.bottoms.length > 1);
    for (const [i, second] of swing.bottoms.entries())
      assert.ok(nclose(second - 2, exact.bottom(i + 1), 1e-5));
  }
});

test("a turning shape turns the body the other way and weight alone changes the momentum", () => {
  const shape = body([
    { distance: () => 0.7, angle: () => 0 },
    { distance: () => 1.4, angle: (t) => 0.5 * Math.sin(3 * t) },
  ]);
  const swing = solve({ start: 0, end: 3, angle: 0.3, rate: 0, knots: [], shape });
  const momentum = (t: number): number => {
    const { inertia, momentum } = shape(t);
    return inertia * swing.at(t, false).rate + momentum;
  };
  const h: number = 1e-4;
  for (const second of [0.4, 1.1, 1.9, 2.7]) {
    const state = swing.at(second, false);
    const { moment, bearing } = shape(second);
    const weight: number = -Gravity.STANDARD * moment * Math.sin(state.angle + bearing);
    assert.ok(nclose((momentum(second + h) - momentum(second - h)) / (2 * h), weight, 1e-2));
    assert.ok(nclose((swing.at(second + h, false).angle - swing.at(second - h, false).angle) / (2 * h), state.rate, 1e-4));
  }
});

test("a shape's sudden speed leaves the momentum and jumps the rate", () => {
  // The second mass starts to turn at one radian per second at 0.5 s.
  const rest = { inertia: 80, momentum: 0, moment: 60, bearing: 0 };
  const swing = solve({
    start: 0, end: 0.6, angle: 0.4, rate: 0.5, knots: [0.5],
    shape: (second, left) => (second > 0.5 || (second === 0.5 && !left) ? { ...rest, momentum: 40 } : rest),
  });
  const before = swing.at(0.5, true), after = swing.at(0.5, false);
  assert.equal(before.angle, after.angle);
  assert.ok(nclose(before.rate - after.rate, 0.5, 1e-12));
});

test("rising at the bottom and sinking at the turn raises the swing", () => {
  // The rider stands up through the bottom and squats at each turning point.
  const length = (raised: number) => body([{ distance: () => 1.6 - 0.3 * raised, angle: () => 0 }])(0);
  const still = solve({ start: 0, end: 2, angle: 0.5, rate: 0, knots: [], shape: () => length(0) });
  const bottom: number = still.bottoms[0]!;
  const pumped = solve({
    start: 0, end: 3, angle: 0.5, rate: 0, knots: [bottom],
    shape: (second, left) => length(second > bottom || (second === bottom && !left) ? 1 : 0),
  });
  const reach = (swing: typeof still): number => {
    let most: number = 0;
    for (let t: number = 1; t <= 2; t += 0.01) most = Math.max(most, Math.abs(swing.at(t, false).angle));
    return most;
  };
  assert.ok(nclose(reach(still), 0.5, 1e-3));
  assert.ok(reach(pumped) > 0.6);
});
