import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsImpact } from "./AutoMoviePhysicsImpact";

describe("Speeds after an impact", (): void => {
  const zero = { x: 0, y: 0, z: 0 };
  const ball = (mass: number, speed: number, height = 0): AutoMoviePhysicsImpact.IBody => {
    const inertia: number = 0.4 * mass * 0.01;
    return {
      body: 0, root: "answers", freedoms: [],
      links: [{
        origin: { x: 0, y: height, z: 0 }, centre: { x: 0, y: height, z: 0 }, mass,
        inertia: Float64Array.of(inertia, inertia, inertia, 0, 0, 0), linear: { x: 0, y: speed, z: 0 }, angular: zero,
      }],
    };
  };
  const side = (body: number, link = 0, answers = body >= 0): AutoMoviePhysicsImpact.ISide => ({ body, link, answers });
  const touch = (a: number, b: number, restitution: number | null, height = 0): AutoMoviePhysicsImpact.ITouch => ({
    statement: -1, a: side(a), b: side(b), point: { x: 0, y: height, z: 0 }, normal: { x: 0, y: 1, z: 0 },
    response: restitution === null ? null : { friction: 0, restitution, stated: true, compliance: null },
  });
  const resolve = (props: Pick<AutoMoviePhysicsImpact.IProps, "bodies" | "touches"> & Partial<AutoMoviePhysicsImpact.IProps>): AutoMoviePhysicsImpact.IImpact => {
    const result = AutoMoviePhysicsImpact.resolve({ joins: [], pushes: [], wanted: null, ...props });
    assert.ok(result.success);
    return result.value;
  };

  test("a ball leaves the ground with its share of the speed", (): void => {
    for (const share of [0, 0.5, 1]) {
      const { bodies: [after], lost } = resolve({ bodies: [ball(2, -3, 0.1)], touches: [touch(-1, 0, share)] });
      assert.ok(after && Math.abs(after.linear.y - 3 * share) < 1e-12);
      assert.ok(Math.abs(lost - 9 * (1 - share ** 2)) < 1e-9);
    }
  });

  test("two balls keep momentum, and all energy at a full rebound", (): void => {
    const { bodies: [lower, upper] } = resolve({ bodies: [ball(3, 2), ball(1, -4, 0.2)], touches: [touch(0, 1, 1, 0.1)] });
    // The closing speed is 6 and the common speed 0.5, so both turn about it.
    assert.ok(lower && Math.abs(lower.linear.y - -1) < 1e-12);
    assert.ok(upper && Math.abs(upper.linear.y - 5) < 1e-12);
  });

  test("a pair that passes changes nothing", (): void => {
    const { bodies: [after], touches: [through] } = resolve({ bodies: [ball(2, -3, 0.1)], touches: [touch(-1, 0, null)] });
    assert.equal(after?.linear.y, -3);
    assert.equal(through?.kind, "none");
  });

  test("a stiff joint puts more mass behind the touch", (): void => {
    const bars = (state: "free" | "stiff"): AutoMoviePhysicsImpact.IBody => ({
      body: 0, root: "answers",
      freedoms: [{ link: 1, last: 1, turns: true, axis: { x: 0, y: 0, z: 1 }, place: { x: 1, y: 0, z: 0 }, state }],
      links: [0.5, 1.5].map((x) => ({
        origin: { x: x - 0.5, y: 0, z: 0 }, centre: { x, y: 0, z: 0 }, mass: 1,
        inertia: Float64Array.of(1e-6, 1 / 12, 1 / 12, 0, 0, 0), linear: { x: 0, y: -1, z: 0 }, angular: zero,
      })),
    });
    const mass = (state: "free" | "stiff"): number => {
      const { touches: [first] } = resolve({
        bodies: [bars(state)],
        touches: [{ ...touch(-1, 0, 0), b: side(0, 1), point: { x: 2, y: 0, z: 0 } }],
      });
      return first?.mass ?? 0;
    };
    // One rigid bar of 2 kg and 2 m shows 1 / (1/2 + 1/(2/3)) = 0.5 kg at its end.
    assert.ok(Math.abs(mass("stiff") - 0.5) < 1e-9);
    // With a hinge in the middle the end shows 1 / 3.5 kg.
    assert.ok(Math.abs(mass("free") - 1 / 3.5) < 1e-9);
  });

  test("the arrival that a wish needs gives the wish", (): void => {
    const wanted = { touch: 0, linear: { x: 0, y: 12, z: 0 }, angular: null };
    const bodies = (speed: number): readonly AutoMoviePhysicsImpact.IBody[] => [ball(3, speed), ball(1, 0, 0.2)];
    const { needed } = resolve({ bodies: bodies(5), touches: [touch(0, 1, 0.5, 0.1)], wanted });
    assert.ok(needed);
    const { bodies: [, away] } = resolve({ bodies: bodies(needed.y), touches: [touch(0, 1, 0.5, 0.1)] });
    assert.ok(Math.abs((away?.linear.y ?? 0) - 12) < 1e-9);
  });
});
