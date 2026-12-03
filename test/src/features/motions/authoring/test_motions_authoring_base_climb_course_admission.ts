import type { IAutoMovieMotionHumanBase } from "@automovie/interface";
import {
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * Pin the shared refusal path of the course and its measurement.
 *
 * Scenarios:
 * 1. A zero rung count is refused before any ladder geometry is read.
 * 2. An access direction that disagrees with the count is refused at binding.
 */
export async function test_motions_authoring_base_climb_course_admission(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "course", length: 8, fixed: true, event: false }],
  });
  const route = {
    type: "ladder", ladder: "ladder", rungs: 0,
    landing: { prop: "loft", point: "edge", direction: "up" },
  } as const;
  check(route, "route.rungs");
  check({ ...route, rungs: -2 }, "route.landing.direction");

  function check(route: IAutoMovieMotionHumanBase.IClimbRoute, axis: string): void {
    const measure = AutoMovieMotionHumanBase.measureClimb(context, { route });
    assert.ok(!measure.success);
    assert.equal(measure.kind, "parameter");
    assert.equal(measure.axis, axis);
    const refuse = captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanBase.climb(context, { route, phases, start: "start", end: "end" }),
    );
    assert.equal(refuse?.axis, axis);
    assert.equal(refuse?.value, measure.value);
  }
}
