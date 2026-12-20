import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieMotionEntityPlan, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionJellyfish } from "./AutoMovieMotionJellyfish";
import { AutoMovieMotionSquid } from "./AutoMovieMotionSquid";
import { playMovement } from "../../../internal/test/motions/entity/playMovement";

const origin: IAutoMovieVector3 = { x: 0, y: -2, z: 0 };
const pulse = {
  radius: 0.15,
  depth: 0.12,
  period: 1,
  contraction: 0.3,
  refill: 0.5,
  closing: 0.3,
  opening: 0.08,
  drag: 1,
  mass: 1,
  start: 0,
  count: 3,
  origin,
  direction: { x: 0, y: 0, z: 1 },
} as const;

/**
 * Each bell pulse drives the body along its course and names its three phases.
 */
for (const [name, movement] of [
  ["jellyfish", AutoMovieMotionJellyfish.pulse(pulse)],
  ["squid", AutoMovieMotionSquid.jet(pulse)],
] as const)
  test(`a ${name}'s pulses drive it along the course and name their phases`, (): void => {
    const moved: ReturnType<typeof playMovement> = playMovement(movement);
    assert.ok(moved.success, JSON.stringify(moved));
    const plan: IAutoMovieMotionEntityPlan = moved.value
      .bodies[0] as IAutoMovieMotionEntityPlan;
    const names: string[] = plan.instants.map((instant) => instant.name);
    for (let k: number = 0; k < pulse.count; ++k)
      for (const phase of ["contract", "refill", "coast"])
        assert.ok(names.includes(`${phase}${k}`), `${phase}${k} in ${names}`);
    const travelled: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
      plan.pose(3).root.position,
      plan.pose(0).root.position,
    );
    assert.ok(travelled.z > 0.01, `it travels ${travelled.z} m ahead`);
    assert.ok(Math.abs(travelled.x) <= 1e-9 && Math.abs(travelled.y) <= 1e-9);
  });
