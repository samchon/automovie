import { AutoMovieArchetypeBox } from "@automovie/archetypes";
import {
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanLook,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionTarget,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanActions,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * A cue draws a glance while the actor travels, turns and keeps a carried prop.
 *
 * Acoustic and visual cues delay the same eye shift by their own drawn
 * latencies. A look to the far rear rides a walking carrier. Two grounded
 * quarter turns choose the positive side of 180 degrees, then the same hand
 * carries the carton into the first resumed step. An uncued rear look refuses.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the two cue timings, the rear glance, the chosen turn direction, the resumed step and the refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Uses the public motion chain, stock carton, stored performer and placed performance. Compares displayed bones and custody during the overlaid glance, then reads the heading and ground contact on the same clock.
 * @evidence contracts/development/testing.md#independent-expectations The quick look is cued before the deliberate look. The walking carrier preserves the same horizontal route, the authored headings are 90 and 180 degrees, and the same left-hand frame continues to carry the carton.
 */
export async function test_motions_lexicon_look_back(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const origin: IAutoMovieVector3 = { x: -0.32, y: 0, z: 0 };
  const turnMark: IAutoMovieVector3 = { ...origin, z: 0.65 };
  const behind: IAutoMovieMotionTarget = {
    kind: "point",
    frame: "world",
    at: { x: -0.2, y: 1.5, z: -0.65 },
  };
  const flank: IAutoMovieMotionTarget = {
    kind: "point",
    frame: "world",
    at: { x: 0.17, y: 1.5, z: 0.6 },
  };
  const look = AutoMovieMotionHumanActions.look;
  const context = motionActionContext<IAutoMovieMotionHumanLook.IParams>(
    body,
    { target: flank, duration: 1.35 },
    { at: origin, subject: "actor", seed: "return glance" },
  );
  function seconds(
    plan: IAutoMovieMotionHumanActionPlan,
    name: string,
  ): number {
    return (
      (plan.events.find((event) => event.name === name)?.share ?? NaN) *
      plan.duration
    );
  }
  const willedEyes = seconds(look.plan(context), "gazeOn");
  for (const [cue, sense, duration] of [
    ["signal", "heard", 0.85],
    ["seen", "seen", 1.35],
  ] as const) {
    const plan = look.plan({
      ...context,
      params: { target: flank, cue, duration },
    });
    const reaction = plan.variations?.find(
      (use) => use.key === `variation.reaction.${sense}`,
    );
    const eyes = seconds(plan, "gazeOn");
    const settled = seconds(plan, "settled");
    TestValidator.predicate(
      `the ${sense} cue delays the eye shift before the head settles`,
      reaction !== undefined &&
        reaction.value > 0 &&
        nclose(eyes - willedEyes, reaction.value, 1e-9) &&
        eyes < settled &&
        settled < plan.duration &&
        plan.duration === duration,
    );
    const finished = plan.posture(settled);
    TestValidator.predicate(
      "the head turns toward the side while the stand keeps its heading",
      finished.yaw === 0 && (finished.joints.head?.[2] ?? 0) > 20,
    );
  }
  let refused: boolean = false;
  try {
    look.plan({ ...context, params: { target: behind } });
  } catch (error: unknown) {
    refused =
      error instanceof AutoMovieMotionHumanRefusal && error.axis === "cue";
  }
  TestValidator.predicate("looking far back needs an authored cue", refused);

  const carton: IAutoMovieMotionHumanProp = {
    ...AutoMovieMotionHumanObject.prop(
      "carton",
      AutoMovieArchetypeBox.create({ width: 0.43, height: 0.33, depth: 0.36 }),
      { at: { ...origin, y: 0.73, z: 0.37 }, yaw: 0 },
    ),
    held: { subject: "actor", side: "left", site: "right" },
  };
  const actor = AutoMovieMotionHumanChain.subject("actor");
  function take(chain: typeof actor): AutoMovieMotionHumanPerformance {
    return new AutoMovieMotionHumanPerformance({
      seed: "return glance",
      performers: [
        {
          subject: "actor",
          body,
          at: origin,
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [carton],
      composition: chain.node,
    });
  }
  function at(
    scene: AutoMovieMotionHumanPerformance,
    of: string,
    event: string,
  ): number {
    return scene.instant({ of, event });
  }
  const carry = actor.stand({ hold: 0.4 }).walk({ to: turnMark }, "out");
  const control = take(carry);
  const scene = take(
    carry
      .over((head) =>
        head.look(
          { target: behind, cue: "signal", recruit: "head", duration: 0.8 },
          "rear",
        ),
      )
      .walk({ to: turnMark, face: 90 }, "quarter")
      .walk({ to: turnMark, face: 180 }, "reverse")
      .walk({ to: { ...origin, z: 0.3 }, face: 180 }, "resume"),
  );
  const gazeOn = at(scene, "rear", "gazeOn");
  const settled = at(scene, "rear", "settled");
  // The displayed overlay fades out at its end. Sample inside its gaze shift.
  const rear = (gazeOn + settled) / 2;
  function heading(
    performance: AutoMovieMotionHumanPerformance,
    seconds: number,
  ): IAutoMovieVector3 {
    return AutoMovieEngineQuaternion.rotateVector(
      performance.bones("actor", seconds).get("head")!.worldRotation,
      { x: 0, y: 0, z: 1 },
    );
  }
  TestValidator.predicate(
    "the displayed rear glance turns the head during the carrier walk",
    at(scene, "out", "start") < gazeOn &&
      gazeOn < settled &&
      settled < at(scene, "out", "end") &&
      AutoMovieEngineVector3.dot(heading(scene, rear), heading(control, rear)) <
        Math.cos((10 * Math.PI) / 180),
  );
  for (const seconds of [rear, at(scene, "out", "end") - 0.05]) {
    const actual = scene.posture("actor", seconds);
    const alone = control.posture("actor", seconds);
    TestValidator.predicate(
      "the rear look carries the same horizontal walk",
      Math.hypot(actual.root.x - alone.root.x, actual.root.z - alone.root.z) <
        0.001 && actual.yaw === alone.yaw,
    );
  }

  const quarter = at(scene, "quarter", "end");
  const reverse = at(scene, "reverse", "end");
  const firstStep = at(scene, "resume", "leftHeelStrike1");
  const end = at(scene, "resume", "end");
  TestValidator.predicate(
    "the positive side turns through 90 degrees to face back and then steps on",
    quarter < reverse &&
      reverse < firstStep &&
      firstStep < end &&
      Math.abs(scene.posture("actor", quarter).yaw - 90) < 1e-6 &&
      Math.abs(scene.posture("actor", reverse).yaw - 180) < 1e-6 &&
      scene.posture("actor", end).root.z < turnMark.z - 0.25,
  );
  const heel = body.surfaces.sockets.heelLeft;
  const placedHeel =
    AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePlace(
      heel,
      scene.bones("actor", firstStep).get(heel.bone)!,
    );
  TestValidator.predicate(
    "the first resumed heel strike reaches the floor",
    Math.abs(placedHeel.point.y) < 0.015,
  );
  function localCarton(seconds: number): IAutoMovieVector3 {
    const hand = scene.bones("actor", seconds).get("leftHand")!;
    return AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(hand.worldRotation),
      AutoMovieEngineVector3.subtract(
        scene.prop("carton", seconds).position,
        hand.worldPosition,
      ),
    );
  }
  const held = localCarton(at(scene, "out", "start") + 0.05);
  for (const seconds of [rear, quarter, reverse, firstStep, end]) {
    TestValidator.predicate(
      "the same left-hand frame keeps the carton through the look and turn",
      vclose(localCarton(seconds), held, 0.001),
    );
  }
}
