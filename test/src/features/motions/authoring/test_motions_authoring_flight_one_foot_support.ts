import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidSocket,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFlight,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { vclose } from "../../internal/vclose";

/**
 * Pins moving right-foot support between distinct airborne trajectories.
 *
 * Scenarios:
 * 1. A coast ends over the displayed sole while the other leg clears it.
 * 2. The sole plants while the root moves, the ball holds while the heel rises,
 *    and the outgoing arc inherits the released root and its declared velocity.
 * 3. A missed receiving plane and a release beyond leg reach are refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify the incoming, bearing and outgoing seams.
 * @evidence contracts/development/testing.md#behavioral-verification The assertions read a composed, displayed posture and the contact windows on its actual action clock.
 * @evidence contracts/development/testing.md#independent-expectations World FK of the stock heel, sole and ball independently constrains each support and the analytic coasts constrain the root rates.
 */
export async function test_motions_authoring_flight_one_foot_support(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const standing = motionActionContext(body, {});
  const joints: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const { bone, flexion, abduction, twist } of standing.entry.pose.joints)
    joints[bone] = [flexion ?? 0, abduction ?? 0, twist ?? 0];
  joints.leftUpperLeg = [30, 0, 0];
  joints.leftLowerLeg = [75, 0, 0];
  const strike: IAutoMovieMotionHumanPosture = { ...standing.entry.posture, joints, limbs: {} };
  const start: number = 0.12;
  // The support keeps one nearly extended leg on the same point. Its rocker
  // advances the stock ankle by about 0.033 m, so use a short forward travel.
  const incoming: IAutoMovieVector3 = { x: 0.06, y: -0.4, z: 0.1 };
  const into: IAutoMovieVector3 = { x: 0.08, y: 0.55, z: 0.14 };
  const context = motionActionContext(body, {}, {
    posture: { ...strike, root: AutoMovieEngineVector3.addScaled(strike.root, incoming, -start) },
    base: { kind: "airborne" },
  });
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "approach", length: start, fixed: true, event: false },
      { name: "strike", length: 0.16, fixed: true, event: false },
      { name: "pivot", length: 0.15, fixed: true, event: false },
      { name: "release", length: 0.14, fixed: true, event: false },
    ],
  });
  const coast = AutoMovieMotionHumanFlight.arc(context, { phases, start: "start", end: "strike", gravity: 0, velocity: incoming });
  const below = AutoMovieMotionHumanAuthoring.over(context, [coast]);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const height: number = socket(body.poseResolution.resolveMap(display(strike)), "soleRight").y;
  const pivot: number = phases.time("pivot");
  const end: number = phases.time("release");
  const props = { phases, side: "right", start: "strike", pivot: "pivot", end: "release", depth: 0.045, heel: 20, velocity: into, height } as const;
  const support = AutoMovieMotionHumanFlight.supportOneFoot(below, props);
  const departed = AutoMovieMotionHumanFlight.arc(AutoMovieMotionHumanAuthoring.over(below, [support]), {
    phases, start: "release", end: "end", gravity: 0, velocity: into,
  });
  const motion = AutoMovieMotionHumanAuthoring.prepare(context, { phases, base: coast, parts: [support, departed] });
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const shown = (t: number): IAutoMovieMotionHumanPosture => read(t, [], undefined, context.entry.posture);
  const bones = (t: number): IAutoMovieResolvedBones => body.poseResolution.resolveMap(display(shown(t)));
  const eps: number = 0.0001;
  const strikeBone: IAutoMovieResolvedBones = bones(start - eps);
  const bearing: IAutoMovieResolvedBones = bones((start + pivot) / 2);
  const rolling: IAutoMovieResolvedBones = bones((pivot + end) / 2);
  TestValidator.predicate("the plant and rocker hold the visible sockets", (
    vclose(socket(bearing, "soleRight"), socket(strikeBone, "soleRight"), 0.005) &&
    vclose(socket(rolling, "ballRight"), socket(strikeBone, "ballRight"), 0.005) &&
    socket(rolling, "heelRight").y > socket(strikeBone, "heelRight").y + 0.01
  ));
  TestValidator.equals("only the selected foot bears", support.contacts.map((contact) => [contact.part, contact.kind]), [
    ["rightFoot", "plant"], ["rightFoot", "pivot"],
  ]);
  TestValidator.predicate("the plant has a fixed point and the pivot holds the ball",
    typeof support.contacts[0]?.socket === "object" && support.contacts[0].socket.type === "point" && support.contacts[1]?.socket === "ball");
  TestValidator.predicate("all three tangent components survive both seams", (
    vclose(rate(start), incoming, 0.002) && vclose(rate(end), into, 0.002) &&
    vclose(socket(bones(end), "ballRight"), socket(bones(end - eps), "ballRight"), 0.005)
  ));
  TestValidator.equals(
    "an elevated receiving plane cannot catch the shown sole",
    captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanFlight.supportOneFoot(below, { ...props, height: height + 0.1 }),
    )?.axis,
    "heelRight",
  );
  TestValidator.equals(
    "a longer release must stay within the bearing leg's reach",
    captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanFlight.supportOneFoot(below, {
        ...props, velocity: { x: 0.5, y: into.y, z: 0.9 },
      }),
    )?.axis,
    "rightLeg.point",
  );

  function socket(bones: IAutoMovieResolvedBones, key: AutoMovieHumanoidSocket): IAutoMovieVector3 {
    const site = body.surfaces.sockets[key];
    const bone = bones[AutoMovieEngineBoneIndex[site.bone]]!;
    return AutoMovieEngineVector3.add(bone.worldPosition, AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, site.point));
  }

  function rate(t: number): IAutoMovieVector3 {
    return AutoMovieEngineVector3.scale(AutoMovieEngineVector3.subtract(shown(t + eps).root, shown(t - eps).root), 0.5 / eps);
  }
}
