import { AutoMovieEngineMotionCrowd as Crowd } from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

import { vclose } from "../internal/vclose";

/**
 * The three concentric zones choose distinct directions in three dimensions.
 *
 * Scenarios:
 * 1. A neighbour overhead repels, aligns or attracts according to its distance.
 * 2. A narrow visual field hides the same overhead neighbour.
 * 3. A tangential ring mills while a radial group has zero polarization and milling.
 */
export function test_engine_motion_flock_zones(): void {
  const base: Crowd.IFlock = {
    agents: [],
    repulsion: 1,
    orientation: 3,
    attraction: 5,
    speed: 1,
    turn: 3600,
    vision: 360,
    noise: 0,
    seed: "zones",
    start: 0,
    end: 0.1,
  };
  const ahead = { x: 0, y: 0, z: 1 };
  for (const [height, vision, velocity] of [
    [0.5, 360, { x: 0, y: -1, z: 0 }],
    [2, 360, { x: Math.SQRT1_2, y: 0, z: Math.SQRT1_2 }],
    [4, 360, { x: 0, y: 1, z: 0 }],
    [4, 90, ahead],
  ] as const) {
    const result = Crowd.flock({
      ...base,
      vision,
      agents: [
        { at: { x: 0, y: 0, z: 0 }, velocity: ahead },
        { at: { x: 0, y: height, z: 0 }, velocity: { x: 1, y: 0, z: 0 } },
      ],
    });
    if (!result.success) throw new Error(result.fix);
    TestValidator.predicate(
      "zone heading",
      vclose(result.value.agents[0]!.at(0.05).velocity, velocity),
    );
  }
  for (const milling of [true, false]) {
    const agents = Array.from({ length: 8 }, (_, i) => {
      const a = (Math.PI * i) / 4;
      const x = Math.cos(a),
        z = Math.sin(a);
      return {
        at: { x: 4 * x, y: 0, z: 4 * z },
        velocity: milling ? { x: -z, y: 0, z: x } : { x: -x, y: 0, z: -z },
      };
    });
    const result = Crowd.flock({ ...base, agents, turn: 30 });
    if (!result.success) throw new Error(result.fix);
    TestValidator.predicate(
      "balanced group",
      result.value.polarization(0.1) < 1e-8,
    );
    TestValidator.predicate(
      "rotational order",
      Math.abs(result.value.milling(0.1) - Number(milling)) < 0.01,
    );
  }
}
