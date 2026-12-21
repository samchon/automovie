import { describe, expect, it } from "vitest";

import { AutoMoviePhysicsMomentumOperations } from "../../operations/AutoMoviePhysicsMomentumOperations";
import { AutoMoviePhysicsPhysicalAirOperations } from "../../operations/AutoMoviePhysicsPhysicalAirOperations";

describe("Physics G8 aerial laws", () => {
  it("solves and reads 1-D quadratic drag vertical fall continuously across apex", () => {
    const solved = AutoMoviePhysicsPhysicalAirOperations.solveVerticalDragFall(
      2.5,
      3.0,
      0.7,
      70,
    );
    expect(solved).not.toBeNull();
    expect(solved!.seconds).toBeGreaterThan(solved!.drag.ascent);

    const origin = { x: 1, y: 2.5, z: -2 };
    const launch = { x: 0, y: 3.0, z: 0 };
    const atStart = AutoMoviePhysicsPhysicalAirOperations.readVerticalDragFall(
      origin,
      launch,
      solved!.drag,
      0,
    );
    expect(atStart.position.y).toBeCloseTo(2.5, 12);
    expect(atStart.velocity.y).toBeCloseTo(3.0, 12);

    const atApex = AutoMoviePhysicsPhysicalAirOperations.readVerticalDragFall(
      origin,
      launch,
      solved!.drag,
      solved!.drag.ascent,
    );
    expect(Math.abs(atApex.velocity.y)).toBeLessThan(1e-12);
    expect(atApex.position.y).toBeCloseTo(2.5 + solved!.drag.rise, 12);

    const atLand = AutoMoviePhysicsPhysicalAirOperations.readVerticalDragFall(
      origin,
      launch,
      solved!.drag,
      solved!.seconds,
    );
    expect(Math.abs(atLand.position.y)).toBeLessThan(1e-10);
    expect(atLand.velocity.y).toBeLessThan(0);
  });

  it("solves closed-form ballistic launch from apex rise or prescribed duration", () => {
    const byApex = AutoMoviePhysicsPhysicalAirOperations.solveBallisticLaunch({
      delta: { x: 2, y: 0, z: 0 },
      gravity: 9.81,
      pushDuration: 0.2,
      rise: 1.0,
    });
    expect(byApex).not.toBeNull();
    const t = byApex!.seconds;
    expect(byApex!.velocity.y * t - 0.5 * 9.81 * t * t).toBeCloseTo(0, 12);

    const byDuration = AutoMoviePhysicsPhysicalAirOperations.solveBallisticLaunch({
      delta: { x: 0, y: 0.5, z: 3 },
      gravity: 9.81,
      pushDuration: 0,
      duration: 0.8,
    });
    expect(byDuration).not.toBeNull();
    expect(byDuration!.velocity.y * 0.8 - 0.5 * 9.81 * 0.64).toBeCloseTo(0.5, 12);
    expect(byDuration!.velocity.z * 0.8).toBeCloseTo(3, 12);
  });

  it("integrates free-flight rigid-body rotation with exact constant-spin tangent", () => {
    const identity = { x: 0, y: 0, z: 0, w: 1 };
    const zero = { x: 0, y: 0, z: 0 };
    // Unit spherical inertia: w = L, so constant angular momentum L = (pi, 0, 0)
    // rotates around X by exactly pi radians in 1 second.
    const shape = {
      centre: zero,
      relative: zero,
      velocity: zero,
      solve: (L: { readonly x: number; readonly y: number; readonly z: number }) => ({
        x: L.x,
        y: L.y,
        z: L.z,
      }),
    };
    const steps = 16;
    const table = Array.from({ length: 2 * steps + 1 }, (_, i) => ({
      time: i / (2 * steps),
      shape,
    }));
    const dirs = [
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 0, z: 1 },
    ];
    const res = AutoMoviePhysicsMomentumOperations.integrateFreeFlightRotation(
      table,
      identity,
      dirs,
      { x: Math.PI, y: 0, z: 0 },
    );
    expect(res.records).toHaveLength(steps + 1);
    expect(Math.abs(res.pitch - Math.PI)).toBeLessThan(1e-6);
    expect(Math.abs(res.tilt)).toBeLessThan(1e-10);
    expect(Math.abs(res.twist)).toBeLessThan(1e-10);
  });
});
