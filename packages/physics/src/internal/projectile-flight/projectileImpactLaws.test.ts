import { nclose, vclose } from "@automovie/config";
import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";
import type {
  IAutoMovieMotionFlightLaunch as Launch,
  IAutoMovieMotionFlightReader as Flight,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsPhysicalAirOperations as Air } from "../../operations/AutoMoviePhysicsPhysicalAirOperations";

function parabolicArc(launch: Launch): Flight {
  const { origin, velocity, gravity, scope } = launch;
  return {
    interval: scope,
    at(time: number) {
      const dt: number = Math.min(scope.end - scope.start, Math.max(0, time - scope.start));
      return {
        position: {
          x: origin.x + velocity.x * dt + 0.5 * gravity.x * dt * dt,
          y: origin.y + velocity.y * dt + 0.5 * gravity.y * dt * dt,
          z: origin.z + velocity.z * dt + 0.5 * gravity.z * dt * dt,
        },
        velocity: {
          x: velocity.x + gravity.x * dt,
          y: velocity.y + gravity.y * dt,
          z: velocity.z + gravity.z * dt,
        },
      };
    },
  };
}

describe("consolidated projectile impact and swept-bound laws", () => {
  test("resolveSphereImpactResponse reproduces solid-sphere rolling spin-up and sliding cap", () => {
    const impact = {
      id: "floor",
      time: 1,
      normal: { x: 0, y: 1, z: 0 },
      point: { x: 0, y: 0, z: 0 },
      before: { position: { x: 0, y: 1, z: 0 }, velocity: { x: 7, y: -10, z: 0 } },
    };
    const rolling = Air.resolveSphereImpactResponse(
      impact,
      { x: 0, y: 0, z: 0 },
      1,
      { restitution: 0.5, friction: 1, gyration: 2 / 5 },
      { x: 0, y: 0, z: 0 },
    );
    assert.ok(rolling);
    assert.ok(vclose(rolling.after.velocity, { x: 5, y: 5, z: 0 }, 1e-12));
    assert.ok(vclose(rolling.spin, { x: 0, y: 0, z: -5 }, 1e-12));

    const sliding = Air.resolveSphereImpactResponse(
      impact,
      { x: 0, y: 0, z: 0 },
      1,
      { restitution: 0.5, friction: 0.05, gyration: 2 / 5 },
      { x: 0, y: 0, z: 0 },
    );
    assert.ok(sliding);
    // Sliding delta-vx = mu * (1 + e) * vn = 0.05 * 1.5 * 10 = 0.75 m/s.
    assert.ok(nclose(sliding.after.velocity.x, 6.25, 1e-12));
    assert.equal(
      Air.resolveSphereImpactResponse(
        impact,
        { x: 0, y: 0, z: 0 },
        1,
        { restitution: 0.5, friction: 1, gyration: 0.8 },
        { x: 0, y: 0, z: 0 },
      ),
      null,
    );
  });

  test("resolveSweptSphereBounds encloses vertical apex and rejects tilted gravity", () => {
    const launch: Launch = {
      origin: { x: 0, y: 1, z: 0 },
      velocity: { x: 2, y: 10, z: 0 },
      gravity: { x: 0, y: -10, z: 0 },
      radius: 0.25,
      scope: { start: 0, end: 2 },
    };
    const box = Air.resolveSweptSphereBounds(launch, parabolicArc(launch));
    assert.ok(box);
    // Apex at t = 1 s: y = 1 + 5 = 6 m, plus radius 0.25 m = 6.25 m.
    assert.ok(nclose(box.max.y, 6.25, 1e-12));
    assert.ok(nclose(box.max.x, 4.25, 1e-12));
    assert.equal(
      Air.resolveSweptSphereBounds({ ...launch, gravity: { x: 1, y: -10, z: 0 } }, parabolicArc(launch)),
      null,
    );
  });

  test("resolvePlaneImpact isolates moving-plane contact and rejects initial penetration", () => {
    const launch: Launch = {
      origin: { x: 0, y: 7, z: 0 },
      velocity: { x: 7, y: 0, z: 0 },
      gravity: { x: 0, y: -10, z: 0 },
      radius: 1,
      scope: { start: 4, end: 9 },
    };
    const hit = Air.resolvePlaneImpact(launch, parabolicArc(launch), {
      id: "court",
      point: { x: 0, y: 0, z: 0 },
      normal: { x: 0, y: 2, z: 0 },
      velocity: { x: 0, y: 1, z: 0 },
    });
    assert.ok(hit && typeof hit !== "string");
    assert.ok(nclose(hit.time, 5, 1e-12));
    assert.ok(nclose(hit.point.y, 1, 1e-12));

    const penetrating = Air.resolvePlaneImpact(
      { ...launch, radius: 8 },
      parabolicArc({ ...launch, radius: 8 }),
      { id: "court", point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 }, velocity: { x: 0, y: 0, z: 0 } },
    );
    assert.equal(typeof penetrating, "string");
  });

  test("prepareDragSweep and prepareDragLanding enclose and isolate a dragged fall", () => {
    const drag = { coefficient: 0.5, area: 0.05, mass: 0.5 };
    const flight = Air.prepareProjectileDragFlight(
      { origin: { x: 0, y: 5, z: 0 }, velocity: { x: 4, y: 2, z: 0 }, gravity: Gravity.down(), drag },
      2,
    );
    const launch: Launch = {
      origin: { x: 0, y: 5, z: 0 },
      velocity: { x: 4, y: 2, z: 0 },
      gravity: Gravity.down(),
      radius: 0.1,
      scope: { start: 0, end: 2 },
    };
    const bounds = Air.prepareDragSweep(launch, flight);
    assert.ok(bounds);
    assert.ok(bounds.max.y > 5.1);
    const landing = Air.prepareDragLanding(
      { interval: { start: 0, end: 2 }, at: (t) => flight.at(t) },
      "ground",
      0.1,
      4.9,
      { x: 0, y: 1, z: 0 },
    );
    assert.ok(landing && typeof landing !== "string");
    assert.ok(landing.time > 0 && landing.time < 2);
    assert.ok(Math.abs(landing.before.position.y - 0.1) < 1e-6);
  });
});
