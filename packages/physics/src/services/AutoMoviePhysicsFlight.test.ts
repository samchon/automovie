import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsFlight } from "./AutoMoviePhysicsFlight";

describe("A free body", (): void => {
  const still = { x: 0, y: 0, z: 0, w: 1 }, zero = { x: 0, y: 0, z: 0 };
  const interval = { start: 0, end: 2 };
  const line = (kind: "place" | "attitude", from: readonly number[], rate: readonly number[]): IAutoMovieStagedCurve => ({
    kind, width: from.length as 3 | 4, times: Float64Array.of(0, 2), coefficients: Float64Array.from(from.flatMap((value, index) => [value, rate[index] ?? 0, 0, 0])),
  });
  const slab: AutoMoviePhysicsFlight.IBody = {
    body: 0, mass: 5, solids: [], shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.1, 0.4, 0.5, 0, 0, 0), inner: zero }],
  };
  const fly = (props: Partial<AutoMoviePhysicsFlight.IProps>): AutoMoviePhysicsFlight.IFlight => {
    const flight = AutoMoviePhysicsFlight.fly({
      body: slab, gravity: { x: 0, y: -9.81, z: 0 }, tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, interval,
      start: { place: { x: 0, y: 1, z: 0 }, attitude: still, velocity: null, turning: zero }, wishes: [], outside: null, solids: [], ...props,
    });
    assert.ok(flight.success);
    return flight.value;
  };

  test("a place at a second fixes the begin", (): void => {
    const { start } = fly({ interval: { start: 0, end: 1 }, wishes: [{ type: "place", statement: 3, second: 1, at: line("place", [4, 1, 0], [0, 0, 0]) }] });
    assert.ok(Math.abs(start.linear.x - 4) < 1e-9 && Math.abs(start.linear.y - 4.905) < 1e-9);
  });

  test("a place that moves is met where it will be", (): void => {
    const { start } = fly({ interval: { start: 0, end: 1 }, wishes: [{ type: "place", statement: 3, second: 1, at: line("place", [4, 1, 0], [0, 0, 2]) }] });
    assert.ok(Math.abs(start.linear.x - 4) < 1e-9 && Math.abs(start.linear.z - 2) < 1e-9);
  });

  test("turns are counted beside the shortest one", (): void => {
    const { start } = fly({
      interval: { start: 0, end: 1 }, start: { place: zero, attitude: still, velocity: zero, turning: null },
      wishes: [{ type: "attitude", statement: 4, second: 1, at: line("attitude", [0, 0, 0, 1], [0, 0, 0, 0]), turns: { axis: { x: 1, y: 0, z: 0 }, count: 2 } }],
    });
    assert.ok(Math.abs(start.angular.x - 720) < 0.1 && Math.abs(start.angular.y) < 0.1);
  });

  test("a ball bounces on a plate that nothing moves, and stops at one that can answer", (): void => {
    const ball: AutoMoviePhysicsFlight.IBody = {
      ...slab, solids: [{ kind: "sphere", id: "ball", material: "rubber", radius: 0.1, transform: { position: zero, rotation: still } }],
    };
    const plate = (keeps: boolean): AutoMoviePhysicsFlight.ISolid => ({
      body: 1, link: 0, keeps, rolling: 0, resists: null, response: { friction: 0, restitution: 0.5, stated: false, compliance: null },
      solid: { kind: "box", id: "plate", material: "stone", halfExtents: { x: 5, y: 0.5, z: 5 }, transform: { position: { x: 0, y: -0.5, z: 0 }, rotation: still } },
      place: line("place", [0, 0, 0], [0, 0, 0]), attitude: line("attitude", [0, 0, 0, 1], [0, 0, 0, 0]),
    });
    // It falls 1.22625 metres in half a second and arrives with 4.905 metres per second.
    const start = { place: { x: 0, y: 1.32625, z: 0 }, attitude: still, velocity: zero, turning: zero };
    const bounced = fly({ body: ball, start, solids: [plate(true)] });
    assert.equal(bounced.stopped, null);
    assert.ok(Math.abs((bounced.touches[0]?.second ?? 0) - 0.5) < 1e-6);
    // It rises with half the speed, so the second touch follows half a second later.
    assert.ok(Math.abs((bounced.touches[1]?.second ?? 0) - 1) < 1e-6);
    const stopped = fly({ body: ball, start, solids: [plate(false)] });
    assert.ok(stopped.stopped && Math.abs(stopped.stopped.second - 0.5) < 1e-6);
    assert.equal(stopped.stopped.impulse, null);
  });
});
