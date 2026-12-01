import { AutoMovieArchetypeSphericalBall } from "@automovie/archetypes";
import {
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";
import { qclose } from "../../internal/qclose";
import { vclose } from "../../internal/vclose";

/**
 * A prop a hand took hold of and still holds is carried with the grasp the
 * taking action closed on it: the carry captures that action's finger joints
 * (`ICarry.digits`) and the displayed pose of every later action writes them,
 * so the carrying action's own hand does not return under the held prop.
 *
 * A performer picks up a basketball with the right hand and then walks 1.2 m
 * holding it. The walk sets its own hands' fingers (a stock curl), so only the
 * carry keeps the held hand closed on the ball.
 *
 * Scenarios:
 *
 * 1. The ball is held through the walk.
 * 2. The right hand's finger joints are the same at 0.2 s and at 0.5 s into the
 *    walk, to rounding: the kept grasp, not the walk's own hand.
 * 3. They are the grasp: some finger joint differs by more than 5 degrees from the
 *    same walk with nothing held.
 * 4. They continue the pickup's grasp: no finger joint turns by more than half a
 *    degree from the pickup's last displayed frame (1/96 s before its end) to
 *    the walk's first.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the pickup, the held ball, the walk and what the kept grasp must and must not equal.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the stock pickup and walk in a performance and reads the displayed finger joints, against the walk with nothing held.
 * @evidence contracts/development/testing.md#independent-expectations A kept grasp is constant while carried, differs from an empty hand's stock curl by more than the 5 degrees a grasp closes it, and joins the pickup's last frame within the half degree a 96 Hz frame allows a held hand.
 */
export async function test_motions_perform_carried_grasp(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const model = AutoMovieArchetypeSphericalBall.create({
    id: "ball",
    kind: "basketball",
  });
  const ball: IAutoMovieMotionHumanProp = {
    subject: "ball",
    frame: {
      position: { x: -0.3, y: 0.9, z: 0.4 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    points: {},
    shapes: model.shapes(),
    affordances: model.affordances,
    body: model.body,
  };
  const performer: IAutoMovieMotionHumanPerformer = {
    subject: "a",
    body,
    at: { x: 0, y: 0, z: 0 },
    yaw: 0,
    proficiency: { type: "level", level: "elite" },
  };
  const carrying: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "carried-grasp",
      performers: [performer],
      props: [ball],
      composition: AutoMovieMotionHumanChain.subject("a")
        .pickUp(
          { prop: "ball", handle: "grip", lift: 0, hand: "right" },
          "pickup",
        )
        .walk({ to: { x: 0, y: 0, z: 1.2 }, pace: "normal" }, "carry").node,
    });
  const empty: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "carried-grasp",
      performers: [performer],
      props: [],
      composition: AutoMovieMotionHumanChain.subject("a").walk(
        { to: { x: 0, y: 0, z: 1.2 }, pace: "normal" },
        "carry",
      ).node,
    });
  const fingers = (
    performance: AutoMovieMotionHumanPerformance,
    seconds: number,
  ): Map<AutoMovieHumanoidBone, IAutoMovieJointPose> =>
    new Map(
      performance
        .pose("a", seconds)
        .joints.filter((joint: IAutoMovieJointPose): boolean =>
          /^right(Thumb|Index|Middle|Ring|Little)/.test(joint.bone),
        )
        .map((joint: IAutoMovieJointPose) => [joint.bone, joint] as const),
    );
  const turn = (
    a: Map<AutoMovieHumanoidBone, IAutoMovieJointPose>,
    b: Map<AutoMovieHumanoidBone, IAutoMovieJointPose>,
  ): number => {
    let most: number = 0;
    for (const bone of new Set([...a.keys(), ...b.keys()])) {
      const x: IAutoMovieJointPose | undefined = a.get(bone);
      const y: IAutoMovieJointPose | undefined = b.get(bone);
      most = Math.max(
        most,
        Math.hypot(
          (x?.flexion ?? 0) - (y?.flexion ?? 0),
          (x?.abduction ?? 0) - (y?.abduction ?? 0),
          (x?.twist ?? 0) - (y?.twist ?? 0),
        ),
      );
    }
    return most;
  };
  const [pickup, walk] = carrying.segments("a");
  const start: number = walk!.start;
  const still: number = empty.segments("a")[0]!.start;
  const closed: number = carrying.instant({
    of: "pickup",
    event: "gripClosed",
  });

  // 1. Held.
  TestValidator.predicate(
    "the right hand takes possession at closure and holds through the walk",
    carrying
      .play("ball")
      .events.some(
        (event) =>
          event.kind === "hold" &&
          event.subject === performer.subject &&
          event.hands.length === 1 &&
          event.hands[0] === "right" &&
          nclose(event.from, closed, 1e-9) &&
          event.to >= walk!.end - 1e-9,
      ),
  );

  // 2. Constant.
  const kept = fingers(carrying, start + 0.2);
  TestValidator.predicate(
    "the kept grasp stays still while carried",
    kept.size > 0 && turn(kept, fingers(carrying, start + 0.5)) < 1e-9,
  );

  // 3. Not the empty hand's.
  TestValidator.predicate(
    "the kept grasp is not the walk's own hand",
    turn(kept, fingers(empty, still + 0.2)) > 5,
  );

  // 4. Continuous with the pickup.
  TestValidator.predicate(
    "the kept grasp joins the pickup's last frame",
    turn(fingers(carrying, pickup!.end - 1 / 96), fingers(carrying, start)) <
      0.5,
  );

  // The ball's staged frame stands at closure. A rigid wrist displacement
  // carries it from there, with the hand socket's fixed offset cancelling.
  const socket = body.surfaces.sockets.gripRight;
  const wrist: IAutoMovieResolvedBone = carrying
    .bones(performer.subject, closed)
    .get(socket.bone)!;
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    wrist.worldRotation,
  );
  const stagedOffset = AutoMovieEngineVector3.subtract(
    ball.frame.position,
    wrist.worldPosition,
  );
  // The fitted hand trajectory holds its exact keys. Between keys, allow its
  // millimetre origin error and the 0.02 rad turn over the ball's grip offset.
  const { point: socketPoint } =
    AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePlace(
      socket,
      wrist,
    );
  const angularBudget: number = 0.02;
  const positionBudget: number =
    1e-3 +
    AutoMovieEngineVector3.distance(ball.frame.position, socketPoint) *
      angularBudget;
  const later: number = start + 0.5;
  const carriedFrame: IAutoMovieRigidTransform = carrying.prop(
    ball.subject,
    later,
  );
  for (const seconds of [closed - 1 / 96, closed, start, later]) {
    const shown: IAutoMovieRigidTransform = carrying.prop(
      ball.subject,
      seconds,
    );
    let expected: IAutoMovieRigidTransform = ball.frame;
    if (seconds > closed) {
      const carried: IAutoMovieResolvedBone = carrying
        .bones(performer.subject, seconds)
        .get(socket.bone)!;
      const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        carried.worldRotation,
        inverse,
      );
      expected = {
        position: AutoMovieEngineVector3.add(
          carried.worldPosition,
          AutoMovieEngineQuaternion.rotateVector(turn, stagedOffset),
        ),
        rotation: AutoMovieEngineQuaternion.multiply(turn, ball.frame.rotation),
      };
    }
    TestValidator.predicate(
      `the staged or carried ball at ${seconds} s`,
      vclose(
        shown.position,
        expected.position,
        seconds === later ? positionBudget : 1e-9,
      ) &&
        qclose(
          shown.rotation,
          expected.rotation,
          seconds === later ? 1 - Math.cos(angularBudget / 2) : 1e-12,
        ),
    );
  }
  TestValidator.equals(
    "seeking back through closure keeps the same carried frame on replay",
    carrying.prop(ball.subject, later),
    carriedFrame,
  );
}
