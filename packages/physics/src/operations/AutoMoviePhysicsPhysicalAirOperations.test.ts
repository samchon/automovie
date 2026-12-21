import {
  AutoMovieGeometryGravity,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { nclose, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type { IAutoMovieProjectile, IAutoMovieProjectileState, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMoviePhysicsPhysicalAirOperations } from "./AutoMoviePhysicsPhysicalAirOperations";

/** Rounding of a few closed-form products, metres and radians. */
const ROUNDING: number = 1e-9;

const G10: IAutoMovieVector3 = { x: 0, y: -10, z: 0 };

describe("AutoMoviePhysicsPhysicalAirOperations.prepareProjectile", () => {
  it("follows the constant-acceleration closed form from the launch", () => {
    const arc = AutoMoviePhysicsPhysicalAirOperations.prepareProjectile({ origin: { x: 0, y: 10, z: 0 }, velocity: { x: 5, y: 0, z: 0 }, gravity: G10 })(1);
    assert.ok(vclose(arc.position, { x: 5, y: 5, z: 0 }, ROUNDING) && vclose(arc.velocity, { x: 5, y: -10, z: 0 }, ROUNDING));
    // Straight up at 10 m/s tops out at 1 s, 5 m up.
    const apex = AutoMoviePhysicsPhysicalAirOperations.prepareProjectile({ origin: { x: 0, y: 0, z: 0 }, velocity: { x: 0, y: 10, z: 0 }, gravity: G10 })(1);
    assert.ok(vclose(apex.position, { x: 0, y: 5, z: 0 }, ROUNDING) && vclose(apex.velocity, { x: 0, y: 0, z: 0 }, ROUNDING));
    const start = AutoMoviePhysicsPhysicalAirOperations.prepareProjectile({ origin: { x: 1, y: 2, z: 3 }, velocity: { x: 4, y: 5, z: 6 }, gravity: G10 })(0);
    assert.ok(vclose(start.position, { x: 1, y: 2, z: 3 }, ROUNDING) && vclose(start.velocity, { x: 4, y: 5, z: 6 }, ROUNDING));
  });

  it("reads zero drag as the closed form and quadratic drag as a slowing, shortened, repeatable flight", () => {
    const origin: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const velocity: IAutoMovieVector3 = { x: 12, y: 9, z: -3 };
    const zeroAt = AutoMoviePhysicsPhysicalAirOperations.prepareProjectile({ origin, velocity, gravity: AutoMovieGeometryGravity.down(), drag: { coefficient: 0, area: 0.01, mass: 1 } });
    for (let k: number = 0; k <= 20; ++k) {
      const t: number = k / 10;
      const closed = AutoMovieGeometryVector3.add(AutoMovieGeometryVector3.add(origin, AutoMovieGeometryVector3.scale(velocity, t)), AutoMovieGeometryVector3.scale(AutoMovieGeometryGravity.down(), 0.5 * t * t));
      assert.ok(vclose(zeroAt(t).position, closed, ROUNDING), `${t} s`);
    }
    // A 2.72 kg, 0.093 m round shot at 439 m/s and 5 degrees, drag coefficient 0.47.
    const radius: number = 0.093 / 2;
    const angle: number = (5 * Math.PI) / 180;
    const shot = (drag: boolean): IAutoMovieProjectile => ({
      origin,
      velocity: { x: 0, y: 439 * Math.sin(angle), z: 439 * Math.cos(angle) },
      gravity: AutoMovieGeometryGravity.down(),
      ...(drag ? { drag: { coefficient: 0.47, area: Math.PI * radius * radius, mass: 2.72 } } : {}),
    });
    const dragged = AutoMoviePhysicsPhysicalAirOperations.prepareProjectile(shot(true));
    const speeds: number[] = Array.from({ length: 51 }, (_, k) => AutoMovieGeometryVector3.length(dragged(k / 50).velocity));
    assert.ok(speeds.every((speed, k) => k === 0 || speed < speeds[k - 1]!));
    /** The z where the flight comes back down through its launch height, at 10 ms resolution. */
    const range = (at: (t: number) => IAutoMovieProjectileState): number => {
      let t: number = 0.01;
      while (at(t).position.y > 1 && t < 60) t += 0.01;
      return at(t).position.z;
    };
    assert.ok(range(dragged) < range(AutoMoviePhysicsPhysicalAirOperations.prepareProjectile(shot(false))));
    assert.deepEqual(AutoMoviePhysicsPhysicalAirOperations.prepareProjectile(shot(true))(1.37).position, dragged(1.37).position);
  });

  it("turns only the attitude: a spin about +x, or the nose along the velocity", () => {
    const launch = { origin: { x: 0, y: 1.5, z: 0 }, velocity: { x: 0, y: 3, z: 9 }, gravity: AutoMovieGeometryGravity.down() };
    const spun = AutoMoviePhysicsPhysicalAirOperations.prepareProjectile({ ...launch, attitude: { kind: "spin", axis: { x: 1, y: 0, z: 0 }, rate: 720 } });
    const nosed = AutoMoviePhysicsPhysicalAirOperations.prepareProjectile({ ...launch, attitude: { kind: "velocity" } });
    const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const turned = (t: number): number => Math.acos(Math.max(-1, Math.min(1, AutoMovieGeometryVector3.dot(AutoMovieGeometryQuaternion.rotateVector(spun(t).rotation!, up), up))));
    // 720 degrees a second: a full turn by 1 s, a quarter turn by 1/8 s.
    assert.ok(turned(1) <= ROUNDING && nclose(turned(0.125), Math.PI / 2, ROUNDING));
    for (let k: number = 0; k < 10; ++k) assert.deepEqual(spun(k / 10).position, nosed(k / 10).position);
    const state = nosed(0.4);
    const nose = AutoMovieGeometryQuaternion.rotateVector(state.rotation!, { x: 0, y: 0, z: 1 });
    assert.ok(AutoMovieGeometryVector3.dot(nose, AutoMovieGeometryVector3.normalize(state.velocity)) >= 1 - ROUNDING);
  });
});

describe("AutoMoviePhysicsPhysicalAirOperations.prepareProjectile in moving air", () => {
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  /** A unit ball at rest whose drag factor rho Cd A / 2m is 1 in a wind. */
  const blown = (wind: NonNullable<IAutoMovieProjectile["drag"]>["wind"], coefficient: number = 1): IAutoMovieProjectile => ({
    origin: zero,
    velocity: zero,
    gravity: zero,
    drag: { area: 1, coefficient, mass: 1, density: 2, wind },
  });

  /** A ball's state in the gust below: the integral of a signed sine-squared acceleration from rest. */
  function gustState(t: number): { position: number; velocity: number } {
    const phase: number = 4 * Math.PI * t;
    const ripple: number = (1 - Math.cos(phase)) / (8 * Math.PI ** 2);
    const rate: number = Math.sin(phase) / (2 * Math.PI);
    const after: number = t - 0.5;
    return t <= 0.5 ? { position: -(t ** 2) + ripple, velocity: -2 * t + rate } : { position: -0.25 + after ** 2 - after - ripple, velocity: 2 * t - 2 - rate };
  }
  // The air the ball would need to follow gustState exactly, corrected toward it by the point.
  const gust = blown((point, t) => {
    const time: number = Math.min(1, t);
    const expected = gustState(time);
    return { x: expected.velocity - 2 * Math.sin(2 * Math.PI * time) - 0.3 * (point.x - expected.position), y: 0, z: 0 };
  });

  it("coasts toward a constant tailwind analytically and reads a prepared flight without the field", () => {
    let reads: number = 0;
    const tailwind = blown(() => {
      ++reads;
      return { x: 2, y: 0, z: 0 };
    });
    const at = AutoMoviePhysicsPhysicalAirOperations.prepareProjectile({ ...tailwind, flight: AutoMoviePhysicsPhysicalAirOperations.prepareProjectileDragFlight(tailwind, 1) });
    const prepared: number = reads;
    // dv/dt = (2 - v)^2: v = 2 - 2 / (1 + 2t), x = 2t - ln(1 + 2t).
    for (const t of [1, 0.21, 0, 0.8, 0.21]) {
      const state = at(t);
      assert.ok(nclose(state.position.x, 2 * t - Math.log1p(2 * t), 2e-7) && nclose(state.velocity.x, 2 - 2 / (1 + 2 * t), 2e-7), `${t} s`);
    }
    assert.ok(prepared > 0 && reads === prepared);
    const still = AutoMoviePhysicsPhysicalAirOperations.prepareProjectile({ ...tailwind, drag: { ...tailwind.drag!, coefficient: 0 } })(1);
    assert.deepEqual([still.position.x, still.velocity.x, reads], [0, 0, prepared]);
  });

  it("reads a gust at the world point on the flight clock", () => {
    const gustAt = AutoMoviePhysicsPhysicalAirOperations.prepareProjectile(gust);
    for (const t of [0.75, 0.15, 0.5, 1]) {
      const [observed, expected] = [gustAt(t), gustState(t)];
      assert.ok(nclose(observed.position.x, expected.position, 2e-6) && nclose(observed.velocity.x, expected.velocity, 2e-6), `${t} s`);
    }
  });
});

describe("AutoMovieGeometryGravity.down", () => {
  it("hands out standard gravity as a new vector that a caller's edit cannot reach", () => {
    const edited: IAutoMovieVector3 = AutoMovieGeometryGravity.down();
    edited.y = 0;
    assert.deepEqual(AutoMovieGeometryGravity.down(), { x: 0, y: -AutoMovieGeometryGravity.STANDARD, z: 0 });
  });
});

describe("drag-free ball flight between marks", () => {
  const origin = { x: 0, y: 1, z: 0 };
  const air = AutoMoviePhysicsPhysicalAirOperations;
  const gravity = AutoMovieGeometryGravity.down();

  it("reaches the target on the rising arc at the requested launch speed", () => {
    const target = { x: 3, y: 2, z: 4 };
    const shot = air.solveBallFlight(origin, target, 15, "total");
    assert.ok(shot);
    const hit = air.prepareProjectile({ origin, velocity: shot.velocity, gravity })(shot.time);
    assert.ok(vclose(hit.position, target, ROUNDING) && hit.velocity.y > 0);
    assert.ok(nclose(AutoMovieGeometryVector3.length(shot.velocity), 15, ROUNDING));
  });

  it("preserves horizontal speed and falls from rest on the same clock", () => {
    const target = { x: 3, y: 1, z: 4 };
    const pass = air.solveBallFlight(origin, target, 5, "horizontal");
    assert.ok(pass && nclose(pass.time, 1, ROUNDING));
    assert.ok(vclose(air.prepareProjectile({ origin, velocity: pass.velocity, gravity })(pass.time).position, target, ROUNDING));
    const fall = air.prepareProjectile({ origin, velocity: { x: 0, y: 0, z: 0 }, gravity });
    assert.ok(nclose(fall(air.freeFallTime(1)).position.y, 0, ROUNDING));
  });

  it("refuses unreachable marks, indeterminate times and invalid distances", () => {
    assert.equal(air.solveBallFlight(origin, { ...origin, y: 10 }, 1, "total"), null);
    assert.equal(air.solveBallFlight(origin, origin, 1, "horizontal"), null);
    assert.equal(air.solveBallFlight(origin, { ...origin, x: 1 }, Infinity, "total"), null);
    assert.throws(() => air.freeFallTime(-1), RangeError);
  });
});
