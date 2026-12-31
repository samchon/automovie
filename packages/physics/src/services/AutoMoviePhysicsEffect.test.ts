import type { IAutoMovieCompiledEffect } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsEffect } from "./AutoMoviePhysicsEffect";

test.each([8, 16])("a reader skips hidden draws and retains its own trajectories across %i seeks", (burst) => {
  const point = { x: 0, y: 2, z: 0 };
  let bounds = 0;
  const make = (gravity: number): IAutoMovieCompiledEffect => ({
    version: 1, id: "fall", zone: "tray", kind: "spray", seed: 11, digest: "",
    get bounds() { ++bounds; return { min: point, max: point }; },
    start: 0, end: 2, intensity: { from: 1, to: 1 }, fixedStepDuration: 0.125,
    recipe: {
      id: "spray", kind: "spray", seed: 1,
      emission: { rate: 0, burst, duration: 1 },
      particle: {
        lifetime: { min: 2, max: 2 }, size: { min: 0.01, max: 0.01 },
        color: "#335577", opacity: { min: 1, max: 1 },
      },
      motion: {
        wind: { x: 1, y: 0, z: 0 }, rise: 0, turbulence: 0,
        ...(gravity > 0 ? { ballistic: { gravity, floor: 0, retainStains: true } } : {}),
      },
      budget: { maxParticles: 2 }, blend: "alpha",
    },
  });
  const falling = AutoMoviePhysicsEffect.prepare(make(16));
  const drifting = AutoMoviePhysicsEffect.prepare(make(0));
  assert.equal(falling.capacity, 2);
  const before = bounds;
  assert.equal(falling(-1).active, false);
  assert.equal(falling(2).active, false);
  assert.equal(bounds, before);
  const flight = falling(0.25);
  assert.equal(flight.particles.length, 2);
  assert.equal(flight.omitted, burst - 2);
  assert.deepEqual(flight.particles[0]!.position, { x: 0.25, y: 1.5, z: 0 });
  const stain = falling(1);
  assert.equal(stain.particles[0]!.position.y, 0);
  assert.deepEqual(drifting(1).particles[0]!.position, { x: 1, y: 2, z: 0 });
  const active = bounds;
  for (let i = 0; i < burst; ++i)
    assert.deepEqual(falling(i % 2 ? 0.25 : 1), i % 2 ? flight : stain);
  assert.equal(bounds, active);
  assert.deepEqual(AutoMoviePhysicsEffect.prepare(make(16))(0.25), flight);
});
