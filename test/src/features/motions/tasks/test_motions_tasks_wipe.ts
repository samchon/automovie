import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanWipe,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanOperate,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { HumanHand } from "../../../../../packages/motions/src/posture/internal/HumanHand";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * The `wipe` law lays the right palm flat on a counter and circles the patch
 * the asked number of times, then lifts it.
 *
 * On an m-average performer standing facing +Z, a counter's patch 225 mm
 * below the elbow and 0.4 m ahead, two circles:
 *
 * 1. The palm lands as `ready` and `strokeStart` and lifts as `strokeEnd` and
 *    `relax`, the stroke after the landing.
 * 2. Over the stroke, sampled at 30 Hz, the palm stays within 1 cm of the
 *    counter's top and within 1 cm of the drawn circle's rim: a quarter of the
 *    forearm scaled by the pass's size (`trace.amplitude`), both the planner's
 *    1 cm.
 * 3. The same seed replays the same palm; another seed draws another size, so
 *    the two passes differ, each on its own rim.
 * 4. A count that is not a whole number of at least 1 is refused with
 *    `parameter` on `count`, whatever the seed.
 * 5. The plan reports the radius and speed it reads from the shared defaults.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the events, the palm's place on the surface and the circle, the seeds and the refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the law through its public plan and reads the palm off the plan's posture by forward kinematics.
 * @evidence contracts/development/testing.md#independent-expectations The rim is the forearm's quarter times the size the plan reports, and the counter's top is the patch's own height.
 */
export async function test_motions_tasks_wipe(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const top: number = m.shoulderHeight - m.upperArm - 0.225;
  const centre: IAutoMovieVector3 = { x: -0.15, y: top, z: 0.4 };
  const params: IAutoMovieMotionHumanWipe.IParams = {
    on: { kind: "point", at: centre, frame: "world" },
    count: 2,
  };
  function planned(seed: string, count?: number): IAutoMovieMotionHumanActionPlan {
    return AutoMovieMotionHumanOperate.wipe.plan(
      motionActionContext(
        body,
        { ...params, ...(count === undefined ? {} : { count }) },
        { seed },
      ),
    );
  }
  function at(plan: IAutoMovieMotionHumanActionPlan, name: string): number {
    return plan.events.find((e) => e.name === name)!.share * plan.duration;
  }
  function palm(
    plan: IAutoMovieMotionHumanActionPlan,
    seconds: number,
  ): IAutoMovieVector3 {
    return HumanHand.frame(
      body,
      poseBones(body, resolveHumanPosture(body, plan.posture(seconds))),
      "right",
      "palm",
      "flat",
    ).point;
  }
  const plan: IAutoMovieMotionHumanActionPlan = planned("unit");
  TestValidator.predicate(
    "the plan reports the radius share and pace used for the wipe",
    ["wipe.radiusShare", "repeat.speed"].every((key) =>
      plan.defaults?.some((entry) => entry.key === key),
    ),
  );
  TestValidator.predicate(
    "the palm lands as ready and strokeStart and lifts as strokeEnd and relax",
    at(plan, "ready") === at(plan, "strokeStart") &&
      at(plan, "strokeEnd") === at(plan, "relax") &&
      at(plan, "strokeStart") < at(plan, "strokeEnd"),
  );
  function stays(planned: IAutoMovieMotionHumanActionPlan): boolean {
    const size: number =
      (planned.variations ?? []).find((use) => use.key === "trace.amplitude")
        ?.value ?? 1;
    const rim: number = (m.forearm / 4) * size;
    const from: number = at(planned, "strokeStart");
    const to: number = at(planned, "strokeEnd");
    for (let t: number = from; t <= to + 1e-9; t += 1 / 30) {
      const p: IAutoMovieVector3 = palm(planned, t);
      if (Math.abs(p.y - top) > PLANNER) return false;
      if (Math.abs(Math.hypot(p.x - centre.x, p.z - centre.z) - rim) > PLANNER)
        return false;
    }
    return true;
  }
  TestValidator.predicate(
    "the palm stays on the counter and on the drawn circle over the stroke",
    stays(plan),
  );
  const again: IAutoMovieMotionHumanActionPlan = planned("unit");
  const other: IAutoMovieMotionHumanActionPlan = planned("other");
  const middle: number = (at(plan, "strokeStart") + at(plan, "strokeEnd")) / 2;
  TestValidator.predicate(
    "the same seed replays the palm, and another seed draws another pass on its own rim",
    AutoMovieEngineVector3.distance(palm(plan, middle), palm(again, middle)) ===
      0 &&
      (other.variations ?? []).find((use) => use.key === "trace.amplitude")
        ?.value !==
        (plan.variations ?? []).find((use) => use.key === "trace.amplitude")
          ?.value &&
      stays(other),
  );
  TestValidator.predicate(
    "a count that is not a whole number of at least 1 is refused",
    ["unit", "other"].every(
      (seed: string) =>
        refused(() => planned(seed, 0)) && refused(() => planned(seed, 1.5)),
    ),
  );
}

/*
 * How far the planner lets the palm lie from its goal, metres.
 */
const PLANNER: number = 0.01;

function refused(run: () => unknown): boolean {
  try {
    run();
    return false;
  } catch (error) {
    return (
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "parameter" &&
      error.axis === "count"
    );
  }
}
