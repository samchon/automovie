import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanStretch,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanWorkout } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { vclose } from "../../internal/vclose";

/**
 * Keep the cross-body target and both planted feet under a translated heading.
 *
 * Scenarios:
 *
 * 1. The right wrist crosses the left shoulder at arrival and stays beyond it
 *    through a two-and-a-half-second hold.
 * 2. The feet retain their entry ankles at the hold and its boundaries, sampled
 *    out of order.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Exercises a rotated and translated stretch during arrival, hold and release.
 * @evidence contracts/development/testing.md#behavioral-verification Plans one public stretch on a stored body and reads the displayed wrist, shoulder and ankles without a scene or a rendered take.
 * @evidence contracts/development/testing.md#independent-expectations Projecting the wrist relative to the left shoulder onto the authored leftward heading must produce a positive separation. Both ankle positions come independently from the standing entry.
 */
export async function test_motions_exercise_stretch_cross_body(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const yaw: number = 33;
  const context = motionActionContext<IAutoMovieMotionHumanStretch.IParams>(
    body,
    { kind: "crossBody", side: "right", hold: 2.5 },
    { yaw, at: { x: 0.42, y: 0, z: -0.58 }, seed: "cross-body-fixture" },
  );
  const plan: IAutoMovieMotionHumanActionPlan =
    AutoMovieMotionHumanWorkout.stretch.plan(context);
  const arrival: number =
    plan.events.find((event) => event.name === "reachEnd")!.share *
    plan.duration;
  const release: number =
    plan.events.find((event) => event.name === "release")!.share *
    plan.duration;
  const radians: number = (yaw * Math.PI) / 180;
  const left: IAutoMovieVector3 = {
    x: Math.cos(radians),
    y: 0,
    z: -Math.sin(radians),
  };
  for (const seconds of [(arrival + release) / 2, release, arrival]) {
    const { bones } = motionActionContext.display(body, plan.posture(seconds));
    const separation: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      bones.get("rightHand")!.worldPosition,
      bones.get("leftUpperArm")!.worldPosition,
    );
    TestValidator.predicate(
      `the right wrist stays across the left shoulder at ${seconds} s`,
      AutoMovieEngineVector3.dot(separation, left) > 0,
    );
    for (const side of ["left", "right"] as const)
      TestValidator.predicate(
        `the ${side} ankle stays at its entry plant at ${seconds} s`,
        vclose(
          bones.get(`${side}Foot`)!.worldPosition,
          context.entry.feet[side].ankle,
          1e-6,
        ),
      );
  }
}
