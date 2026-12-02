import { AutoMovieMotionMachine } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { fixtureEntities } from "../../internal/fixtureEntities";
import { nclose } from "../../internal/nclose";

/** A motor opens a hinged leaf from rest and holds it at its stop. */
export function test_motions_entity_machine_stroke(): void {
  const props = {
    entity: fixtureEntities.door(),
    placement: fixtureEntities.ORIGIN,
    stroke: { start: 2, from: 0, to: 60, rate: 30, acceleration: 20, jerk: 40 },
  };
  const result = AutoMovieMotionMachine.stroke({ ...props, motor: "leaf" });
  if (!result.success) throw new Error(result.reason);
  const { plan } = result;
  TestValidator.equals("start second", plan.start, 2);
  for (const [second, degrees] of [
    [1, 0],
    [(2 + plan.end) / 2, 30],
    [plan.end + 1, 60],
  ] as const)
    TestValidator.equals(
      "motor travel at " + second,
      nclose(plan.pose(second).travels.leaf!, degrees, 1e-9),
      true,
    );
  const fixed = AutoMovieMotionMachine.stroke({ ...props, motor: "frame" });
  TestValidator.equals("fixed frame refused", fixed.success, false);
}
