import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanAuthoring } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanGuard } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanGuard";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * The fighting stance (`AutoMovieMotionHumanGuard.take`) is measured on the
 * body and taken from a square stance facing +Z.
 *
 * Scenarios, the stance forming over 0.6 s and held 1 s more, leading left:
 *
 * 1. Once set, the lead (left) ankle stands ahead of the rear along the line
 *    (+Z) by the stance's length, 2 × 1.2 shoulder half-widths, and the
 *    ankles stand two hip half-widths apart across it.
 * 2. The body has turned 30 degrees from the line, the lead shoulder forward:
 *    its heading is −30 degrees.
 * 3. Held, the root dips at half a bounce period (0.25 s at two bounces a
 *    second) and is back at the set height after a whole one (0.5 s).
 * 4. A stance set before it forms is refused on `to`.
 * 5. The same props give the same postures.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the stance's length, its width, the turn, the bounce and the refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Composes the stance's part on the entry base and samples the act's posture once set and while held.
 * @evidence contracts/development/testing.md#independent-expectations The expected spans are the body's own measures times the stance's ratios; the heading is the stated turn; the bounce's period is its rate.
 */
export async function test_motions_authoring_guard_take(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext<object> = motionActionContext(body, {});
  const phases: IAutoMovieMotionHumanPhases<"form" | "set" | "start" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "form", length: 0.6, event: false },
        { name: "set", length: 1 },
      ],
    });
  function compose(): IAutoMovieMotionHumanActionPlan {
    return AutoMovieMotionHumanAuthoring.act(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [AutoMovieMotionHumanGuard.take(context, { phases, from: "start", to: "set", lead: "left" })],
    });
  }
  const plan: IAutoMovieMotionHumanActionPlan = compose();
  const set: number = phases.at("set");
  const apart: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    plan.posture(set).limbs.leftLeg!.point,
    plan.posture(set).limbs.rightLeg!.point,
  );
  // Closed-form placements in binary64: 1e-9 m.
  TestValidator.predicate(
    "the lead ankle stands the stance's length ahead and two hip half-widths across",
    nclose(apart.z, 2 * 1.2 * body.measure.shoulderHalfWidth, 1e-9) &&
      nclose(apart.x, 2 * body.measure.hipHalfWidth, 1e-9),
  );
  TestValidator.predicate(
    "the body turns 30 degrees from the line, the lead shoulder forward",
    nclose(plan.posture(set).yaw, -30, 1e-9),
  );
  const height = (seconds: number): number => plan.posture(seconds).root.y;
  TestValidator.predicate(
    "the held root dips at half a bounce and is back after a whole one",
    height(set + 0.25) < height(set) - 1e-6 && nclose(height(set + 0.5), height(set), 1e-9),
  );
  TestValidator.predicate(
    "a stance set before it forms is refused",
    (() => {
      try {
        AutoMovieMotionHumanGuard.take(context, { phases, from: "set", to: "start" });
        return false;
      } catch (error) {
        return (
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "parameter" &&
          error.axis === "to"
        );
      }
    })(),
  );
  const again: IAutoMovieMotionHumanActionPlan = compose();
  TestValidator.predicate(
    "the same props give the same postures",
    [0, set / 2, set, set + 0.25, phases.duration].every(
      (seconds: number): boolean =>
        JSON.stringify(plan.posture(seconds)) === JSON.stringify(again.posture(seconds)),
    ),
  );
}
