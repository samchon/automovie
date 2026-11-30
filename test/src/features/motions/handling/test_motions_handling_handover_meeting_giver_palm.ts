import {
  AutoMovieEngineCompositionPose,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHandover,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanStance } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { HumanGrasp } from "../../../../../packages/motions/src/handling/internal/HumanGrasp";
import { HumanHandover } from "../../../../../packages/motions/src/handling/internal/HumanHandover";
import { HumanHandoverMeeting } from "../../../../../packages/motions/src/handling/internal/HumanHandoverMeeting";
import { handshake } from "../../../../../packages/motions/src/handling/internal/handshake";
import { HumanHand } from "../../../../../packages/motions/src/posture/internal/HumanHand";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { testAffordance } from "../../internal/fixtures/testAffordance";
import { nclose } from "../../internal/nclose";

/**
 * A handover's meeting bounds the giver's reach at the giver's own palm, not at
 * the receiving grip: the giver holds the prop elsewhere and the palm goes with
 * it, the prop offered unturned, so the palm arrives at the grip's meeting
 * point plus its offset from the grip.
 *
 * Two average men stand 1.0 m apart facing each other, both acting with the
 * right hand. The giver's right palm holds a prop whose receiving grip lies 0.1
 * m behind the palm, toward the giver. The meeting
 * (`HumanHandoverMeeting.goal`, then the mutual goal) places the grip.
 *
 * Scenarios:
 *
 * 1. The giver's palm at the offer (its place at the start moved by the grip's
 *    shift) lies as far from the giver's shoulder as the grip from the
 *    receiver's, the same share of the same comfortable reach (to 0.1 mm).
 * 2. That palm lies within the giver's straight arm (`limit`).
 */
export async function test_motions_handling_handover_meeting_giver_palm(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  function person(
    at: IAutoMovieVector3,
    yaw: number,
  ): IAutoMovieMotionHumanHandover.IPerson {
    const posture = AutoMovieMotionHumanStance.stand.posture(body, at, yaw);
    return {
      body,
      side: "right",
      bones: poseBones(body, resolveHumanPosture(body, posture)),
    };
  }
  const giver = person({ x: 0, y: 0, z: 0 }, 0);
  const receiver = person({ x: 0, y: 0, z: 1 }, 180);
  const palm: IAutoMovieVector3 = HumanHand.frame(
    body,
    giver.bones,
    "right",
    "palm",
  ).point;
  const handle: IAutoMovieAffordance = testAffordance(
    "handle",
    "handle",
    { x: 0, y: 0, z: 0 },
    undefined,
    { grip: "power", aperture: 0.03, symmetry: "round", length: 0.1 },
  );
  const frame: IAutoMovieRigidTransform = {
    position: AutoMovieEngineVector3.add(palm, { x: 0, y: 0, z: -0.1 }),
    rotation: AutoMovieEngineQuaternion.identity(),
  };
  const prop: IAutoMovieMotionHumanProp = {
    subject: "mug",
    frame,
    points: {},
    affordances: [handle],
    shapes: [
      {
        id: "handle",
        kind: "box",
        material: "wood",
        transform: {
          position: { x: 0, y: 0, z: 0 },
          rotation: AutoMovieEngineQuaternion.identity(),
        },
        halfExtents: { x: 0.015, y: 0.05, z: 0.015 },
      },
    ],
  };
  const meet: IAutoMovieVector3 = AutoMovieEngineCompositionPose.mutualGoal(
    HumanHandoverMeeting.goal(
      { giver, receiver, prop, frame, handle: "handle" },
      HumanHandover.EXCHANGE,
    ),
  ).point;
  const grip: IAutoMovieVector3 = HumanGrasp.at(prop, "handle", frame).point;
  const offered: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    palm,
    AutoMovieEngineVector3.subtract(meet, grip),
  );
  function shoulder(
    who: IAutoMovieMotionHumanHandover.IPerson,
  ): IAutoMovieVector3 {
    return who.bones.get("rightUpperArm")!.worldPosition;
  }
  const own: number = AutoMovieEngineVector3.distance(offered, shoulder(giver));
  const other: number = AutoMovieEngineVector3.distance(
    meet,
    shoulder(receiver),
  );

  // 1. The same share of the same reach.
  TestValidator.predicate(
    "the giver's palm lies as far from its shoulder as the grip from the receiver's",
    nclose(own, other, 1e-4),
  );

  // 2. Within the straight arm.
  TestValidator.predicate(
    "the giver's palm lies within its straight arm",
    own <= handshake.arm(body, "right", shoulder(giver)).limit,
  );
}
