import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import { AutoMovieMotionHumanAuditGround } from "../../../../../packages/motions/src/audit/internal/AutoMovieMotionHumanAuditGround";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { vclose } from "../../internal/vclose";
import { standPosture } from "../../../../../packages/motions/src/compose/locomotion/stand";
import { humanFootSockets } from "../../../../../packages/motions/src/posture/internal/humanFootSockets";

/** Rounding of a rotation and a sum, metres. */
const ROUNDING: number = 1e-12;

/**
 * `AutoMovieMotionHumanAuditGround.held` names a planted foot's contact: a
 * declared rest-frame point placed by the displayed foot bone (`position +
 * rotation * point`, keyed `contact`), a declared sole socket, or else the
 * lowest sole socket, the heel winning a tie within a micrometre.
 *
 * Scenarios, the average man's quiet stance:
 *
 * 1. A declared point 0.1 m ahead of and 0.05 m below the left ankle is placed by
 *    the left foot's displayed frame.
 * 2. A declared ball is the ball socket.
 * 3. Undeclared, the contact is a sole socket no higher than any other within a
 *    micrometre.
 *
 * The body is built whole (`humanFixtureBody`): the sole sockets are placed on
 * the body's displayed foot bones.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names direct contact, named ball socket and a default socket within a micrometre of the lowest.
 * @evidence contracts/development/testing.md#behavioral-verification Calls AuditGround.held on the displayed left foot with typed explicit-point, ball and unmarked placements, then reads contact keys and points.
 * @evidence contracts/development/testing.md#independent-expectations The explicit offset in its foot frame is rotated and added to the ankle. The ball is checked against its named socket, and the default must be a listed socket no higher than any other by more than one micrometre.
 */
export async function test_motions_audit_auto_movie_motion_human_audit_ground_held(): Promise<void> {
  // Reads the body's foot sole geometry (`humanFootSockets`); the parameter is the whole body record, which has no stored or partial typed form without a cast.
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = poseBones(
    body,
    resolveHumanPosture(body, standPosture(body, { x: 0, y: 0, z: 0 }, 0)).pose,
  );
  const foot: IAutoMovieResolvedBone = bones.get("leftFoot")!;
  const declared: IAutoMovieVector3 = { x: 0, y: -0.05, z: 0.1 };
  const point: AutoMovieMotionHumanAuditGround.IHeld =
    AutoMovieMotionHumanAuditGround.held(body, bones, "left", declared);
  TestValidator.predicate(
    "a declared point",
    point.key === "contact" &&
      vclose(
        point.point,
        AutoMovieEngineVector3.add(
          foot.worldPosition,
          AutoMovieEngineQuaternion.rotateVector(foot.worldRotation, declared),
        ),
        ROUNDING,
      ),
  );
  const sole: IAutoMovieMotionHumanFoot.ISocket[] = humanFootSockets(
    body,
    bones,
    "left",
  );
  const ball: AutoMovieMotionHumanAuditGround.IHeld =
    AutoMovieMotionHumanAuditGround.held(body, bones, "left", "ball");
  TestValidator.predicate(
    "a declared ball",
    ball.key === "ball" &&
      vclose(
        ball.point,
        sole.find(
          (s: IAutoMovieMotionHumanFoot.ISocket): boolean =>
            s.socket === "ball",
        )!.point,
        ROUNDING,
      ),
  );
  const lowest: AutoMovieMotionHumanAuditGround.IHeld =
    AutoMovieMotionHumanAuditGround.held(body, bones, "left", undefined);
  TestValidator.predicate(
    "the lowest socket",
    sole.some(
      (s: IAutoMovieMotionHumanFoot.ISocket): boolean =>
        s.socket === lowest.key,
    ) &&
      sole.every(
        (s: IAutoMovieMotionHumanFoot.ISocket): boolean =>
          lowest.point.y <= s.point.y + 1e-6,
      ),
  );
}
