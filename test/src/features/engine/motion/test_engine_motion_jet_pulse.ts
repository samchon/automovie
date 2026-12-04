import { AutoMovieEngineMotionJet } from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/**
 * A settled pulse preserves its incoming speed at the next contraction.
 *
 * Scenarios:
 *
 * 1. Unit terminal speed and drag, tanh(power duration) = 1/2, and one
 *    second of glide give inlet speed (sqrt(13) - 1) / 6 from the periodic
 *    momentum balance. Integrating the speed gives 0.9099541673 m per pulse.
 * 2. Refill finishes halfway through the glide. A second pulse repeats the
 *    first in world space, and both ends hold their placement.
 */
export function test_engine_motion_jet_pulse(): void {
  const power: number = Math.log(3) / 2;
  const period: number = 1 + power;
  const swim = AutoMovieEngineMotionJet.prepare({
    radius: 1,
    depth: power * 2,
    closing: 0.5,
    opening: 1,
    density: 1,
    mass: Math.PI,
    drag: 1,
    period,
    contraction: power / period,
    refill: 0.5 / period,
    start: 0,
    count: 2,
    origin: { x: 2, y: 0, z: 0 },
    direction: { x: 3, y: 0, z: 0 },
  });
  if (!swim.success) throw new Error(swim.fix);
  const plan = swim.value;
  TestValidator.predicate(
    "settled stride",
    nclose(plan.stride, 0.909954167269, 1e-10),
  );
  TestValidator.predicate(
    "second pulse inlet",
    nclose(plan.at(period).velocity.x, (Math.sqrt(13) - 1) / 6),
  );
  TestValidator.predicate(
    "coast speed",
    nclose(plan.at(power + 0.5).velocity.x, 2 / Math.sqrt(13)),
  );
  TestValidator.predicate("full contraction", nclose(plan.closing(power), 1));
  TestValidator.predicate("refilled", nclose(plan.closing(power + 0.5), 0));
  TestValidator.predicate(
    "two pulse advance",
    nclose(plan.at(4).transform.position.x, 2 + 2 * plan.stride),
  );
  TestValidator.predicate(
    "held",
    plan.at(-1).velocity.x === 0 && plan.at(4).velocity.x === 0,
  );
  TestValidator.predicate(
    "cue order",
    plan.instants.map((i) => i.label).join(" ") === "contract0 refill0 coast0 contract1 refill1 coast1",
  );
}
