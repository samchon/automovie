import {
  AutoMovieEngineAir,
  AutoMovieEngineMotionHop,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieProjectileState,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * Repeated hop flights match the public gravity-only projectile reader.
 *
 * Scenarios:
 *
 * 1. The projectile launched at rest length with speed sqrt(2 g h) matches
 *    takeoff, rising flight, apex and descent in both hops.
 * 2. The descending projectile reaches the next touchdown at rest length
 *    with its incoming speed. Outside the plan both ends hold at rest.
 *
 */
export function test_engine_motion_hop_projectile(): void {
  const g: number = 9.80665;
  const apex: number = 0.45;
  const speed: number = Math.sqrt(2 * g * apex);
  const rise: number = speed / g;
  const origin: IAutoMovieVector3 = { x: -2, y: 1, z: 5 };
  const launch: IAutoMovieVector3 = { x: -2, y: 1.6, z: 5 };
  const gravity: IAutoMovieVector3 = { x: 0, y: -g, z: 0 };
  const rest: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const rounding: number = 1e-12;
  const result: ReturnType<typeof AutoMovieEngineMotionHop.prepare> =
    AutoMovieEngineMotionHop.prepare({
      mass: 1,
      stiffness: 150,
      leg: 0.6,
      apex,
      distance: 0,
      count: 2,
      origin,
      direction: { x: 1, y: 0, z: 0 },
    });
  if (!result.success) throw new Error(result.fix);
  const plan: AutoMovieEngineMotionHop.IPlan = result.value;
  const projectileAt: (t: number) => IAutoMovieProjectileState =
    AutoMovieEngineAir.prepareProjectile({
      origin: launch,
      velocity: { x: 0, y: speed, z: 0 },
      gravity,
    });

  for (const index of [1, 0]) {
    const hop: AutoMovieEngineMotionHop.IHop = plan.hops[index]!;
    const touchdown: number = plan.hops[index + 1]?.stance.start ?? plan.end;
    for (const elapsed of [1.4 * rise, 0, rise, rise / 3]) {
      const t: number = hop.stance.end + elapsed;
      const sample: IAutoMovieMotionFrameSample = plan.at(t);
      const expected: IAutoMovieProjectileState = projectileAt(elapsed);
      TestValidator.predicate(
        `hop ${index + 1}, flight second ${elapsed}`,
        vclose(sample.transform.position, expected.position, rounding) &&
          vclose(sample.velocity, expected.velocity, rounding) &&
          vclose(sample.acceleration!, gravity, rounding) &&
          nclose(plan.leg(t), 0.6, rounding),
      );
    }
    const incoming: IAutoMovieMotionFrameSample = plan.at(touchdown);
    const landed: IAutoMovieProjectileState = projectileAt(2 * rise);
    TestValidator.predicate(
      `hop ${index + 1} joins the incoming touchdown`,
      nclose(touchdown - hop.stance.end, 2 * rise, rounding) &&
        vclose(incoming.transform.position, landed.position, rounding) &&
        vclose(incoming.velocity, landed.velocity, rounding) &&
        vclose(incoming.acceleration!, gravity, rounding),
    );
  }

  for (const t of [plan.start - 1, plan.end + 1]) {
    const sample: IAutoMovieMotionFrameSample = plan.at(t);
    TestValidator.predicate(
      `outside-plan rest at ${t}`,
      vclose(sample.transform.position, launch, rounding) &&
        vclose(sample.velocity, rest, rounding) &&
        vclose(sample.acceleration!, rest, rounding) &&
        nclose(plan.leg(t), 0.6, rounding),
    );
  }
}
