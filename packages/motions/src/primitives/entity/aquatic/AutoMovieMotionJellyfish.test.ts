import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieMotionEntityPlan, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionJellyfish } from "./AutoMovieMotionJellyfish";
import { AutoMovieMotionJet } from "./AutoMovieMotionJet";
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
  ["scallop", AutoMovieMotionJet.swim(pulse)],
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

/** A wider bell drives further, another course goes its own way, and a turned jet comes back. */
for (const [name, swim] of [
  ["jellyfish", AutoMovieMotionJellyfish.pulse],
  ["scallop", AutoMovieMotionJet.swim],
  ["squid", AutoMovieMotionSquid.jet],
] as const)
  test(`a ${name} goes by the size of its bell and turns back when told`, (): void => {
    const way = (more: Partial<Parameters<typeof swim>[0]>): ((time: number) => number) => {
      const moved = playMovement(swim({ ...pulse, direction: { x: 0.6, y: 0.8, z: 0 }, ...more }));
      if (!moved.success) assert.fail(JSON.stringify(moved.errors));
      const body = moved.value.bodies[0]!;
      return (time) => {
        const { x, y, z } = AutoMovieGeometryVector3.subtract(body.pose(time).root.position, body.pose(0).root.position);
        const along: number = 0.6 * x + 0.8 * y;
        assert.ok(Math.hypot(x - 0.6 * along, y - 0.8 * along, z) <= 1e-9, "it leaves its course");
        return along;
      };
    };
    const small = way({});
    const large = way({ radius: 0.18 });
    assert.ok(small(3) > 0.01 && large(3) > small(3) * 1.1, `${small(3)} and ${large(3)} m`);
    // Each settled pulse carries it as far as the last.
    assert.ok(Math.abs(small(3) - 3 * small(1)) <= 1e-6);
    const back = way({ count: 6, reverseAt: 2 });
    assert.ok(back(6) < back(2), `${back(2)}, then ${back(6)} m`);
    assert.equal(playMovement(swim({ ...pulse, contraction: 0.7, refill: 0.6 })).success, false);
  });
