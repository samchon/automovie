import {
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionMeeting,
  IAutoMovieMotionMeetingKind,
  IAutoMovieMotionMeetingRole,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanMeeting } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanMeeting";
import { motionMeeting } from "../../../../../packages/motions/src/compose/internal/motionMeeting";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";
import { standPosture } from "../../../../../packages/motions/src/compose/locomotion/stand";

/**
 * `AutoMovieMotionHumanMeeting.KINDS` entries evaluated by `share`: one contact
 * both performers read, placed by the entry-independent rule, whichever plans
 * first.
 *
 * Two bodies (m-average at the origin facing +Z, f-small facing it across a
 * floor gap) stand at rest:
 *
 * 1. Handshake, 0.9 m apart: the contact both performers read is one point, the
 *    same from either performer's plan and with the roles swapped, at the mean
 *    of the two waist heights, where both arms reach the same share of their
 *    reach to the palm's middle (upper arm, forearm and half the hand) about
 *    the acting shoulders. The right palms face across the line between the
 *    shoulders, each toward its body's left, opposed. Both read the same
 *    instants.
 * 2. A given hold of 2 s parts the hands exactly 2 s after the contact.
 * 3. Low five, 0.6 m apart (hip-height palms reach less far than waist-height
 *    ones): the initiator's palm faces up and the responder's down, at the
 *    mean of the two hip heights.
 * 4. Hand kiss, 1 m apart: the contact lies at the presenter's chest height,
 *    on the sphere about the kisser's hips through its mouth at rest (the bow
 *    keeps that distance).
 * 5. Refusals: a handshake 3 m apart is refused with `reach` on `roles`, the
 *    feasible gap at most the two floor radii of the arms' reach at the band;
 *    a role the entry does not declare with `parameter` on `roles[0].name`.
 *
 * Points compare within 1e-9 m, the round-off of the closed-form solve; the
 * two performers' reads compare exactly, since they resolve one meeting from
 * the same inputs.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the shared point, the equal share, the band heights, the facings, the bow sphere, the hold and each refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public owner's `share` for each role on stored bodies, with the meeting resolved by the performance's meeting over both roles.
 * @evidence contracts/development/testing.md#independent-expectations The heights are each body's measured waist, hip and chest heights above its standing root; the shares are each contact's distance from its role's shoulder over upper arm, forearm and half the hand; the palms' facing is the horizontal perpendicular of the line between the shoulders; the bow sphere's radius is the hips-to-mouth distance at rest; the feasible gap is the sum of `sqrt(R^2 - dy^2)` over both arms.
 */
export async function test_motions_authoring_meeting_kinds(): Promise<void> {
  const tall: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const small: IAutoMovieMotionHumanBody = await humanFixtureBody("f-small");

  // A performer standing at rest at a floor point, as a meeting reads it.
  function role(
    name: string,
    subject: string,
    body: IAutoMovieMotionHumanBody,
    z: number,
    yaw: number,
  ): IAutoMovieMotionMeetingRole {
    const posture: IAutoMovieMotionHumanPosture = standPosture(
      body,
      { x: 0, y: 0, z },
      yaw,
    );
    return {
      name,
      subject,
      body,
      posture,
      bones: poseBones(body, resolveHumanPosture(body, posture).pose),
    };
  }
  // Both performers' reads of one meeting, the tall one first.
  function reads(
    kind: IAutoMovieMotionHumanMeeting.Kind,
    names: readonly [string, string],
    gap: number,
    hold?: number,
  ): IReads {
    const ra: IAutoMovieMotionMeetingRole = role(names[0], "a", tall, 0, 0);
    const rb: IAutoMovieMotionMeetingRole = role(
      names[1],
      "b",
      small,
      gap,
      180,
    );
    const props: IAutoMovieMotionHumanMeeting.IShare = {
      kind,
      roles: [
        { name: names[0], subject: "a", side: "right" },
        { name: names[1], subject: "b", side: "right" },
      ],
      ...(hold === undefined ? {} : { hold }),
    };
    function context(
      body: IAutoMovieMotionHumanBody,
      subject: string,
      z: number,
      yaw: number,
    ): IAutoMovieMotionHumanActionContext<object> {
      return motionActionContext(
        body,
        {},
        {
          subject,
          at: { x: 0, y: 0, z },
          yaw,
          meeting: ((k: IAutoMovieMotionMeetingKind): IAutoMovieMotionMeeting =>
            motionMeeting(k, [ra, rb], {
              start: 0,
            })) as IAutoMovieMotionHumanActionContext["meeting"],
        },
      );
    }
    return {
      a: AutoMovieMotionHumanMeeting.share(context(tall, "a", 0, 0), props),
      b: AutoMovieMotionHumanMeeting.share(
        context(small, "b", gap, 180),
        props,
      ),
      first: ra,
      second: rb,
    };
  }
  function shoulder(r: IAutoMovieMotionMeetingRole): IAutoMovieVector3 {
    return r.bones.get("rightUpperArm")!.worldPosition;
  }
  function reach(r: IAutoMovieMotionMeetingRole): number {
    return (
      r.body.measure.upperArm + r.body.measure.forearm + r.body.measure.hand / 2
    );
  }
  function up(
    shared: IAutoMovieMotionHumanMeeting.IShared,
    name: string,
  ): IAutoMovieVector3 {
    return AutoMovieEngineQuaternion.rotateVector(
      shared.frames[name]!.rotation,
      { x: 0, y: 1, z: 0 },
    );
  }

  // 1. Handshake.
  const shake: IReads = reads("handshake", ["initiator", "responder"], 0.9);
  const swapped: IReads = reads("handshake", ["responder", "initiator"], 0.9);
  const point: IAutoMovieVector3 = shake.a.frames.initiator!.position;
  const shares: readonly [number, number] = [
    AutoMovieEngineVector3.distance(point, shoulder(shake.first)) /
      reach(shake.first),
    AutoMovieEngineVector3.distance(point, shoulder(shake.second)) /
      reach(shake.second),
  ];
  TestValidator.predicate(
    "both roles and both performers read one contact",
    vclose(shake.a.frames.responder!.position, point, 0) &&
      vclose(shake.b.frames.initiator!.position, point, 0),
  );
  TestValidator.predicate(
    `swapping the roles keeps the contact (${JSON.stringify(swapped.a.frames.responder!.position)} vs ${JSON.stringify(point)})`,
    vclose(swapped.a.frames.responder!.position, point, 1e-9),
  );
  TestValidator.predicate(
    `the contact sits at the mean waist height at equal shares (y ${point.y}, shares ${shares[0]}, ${shares[1]})`,
    nclose(
      point.y,
      (shake.first.posture.root.y +
        tall.measure.waistHeight +
        shake.second.posture.root.y +
        small.measure.waistHeight) /
        2,
      1e-9,
    ) &&
      nclose(shares[0], shares[1], 1e-9) &&
      shares[0] < 1,
  );
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
    x: shoulder(shake.second).x - shoulder(shake.first).x,
    y: 0,
    z: shoulder(shake.second).z - shoulder(shake.first).z,
  });
  const left: IAutoMovieVector3 = { x: across.z, y: 0, z: -across.x };
  TestValidator.predicate(
    "the right palms face across the line between the shoulders, opposed",
    vclose(up(shake.a, "initiator"), left, 1e-9) &&
      vclose(
        up(shake.a, "responder"),
        AutoMovieEngineVector3.scale(left, -1),
        1e-9,
      ),
  );
  TestValidator.equals(
    "either performer reads the same instants",
    shake.b.meeting.instants,
    shake.a.meeting.instants,
  );

  // 2. A given hold.
  const held: IReads = reads("handshake", ["initiator", "responder"], 0.9, 2);
  TestValidator.predicate(
    "a 2 s hold parts the hands 2 s after the contact",
    nclose(
      held.a.meeting.instants.relax - held.a.meeting.instants.stroke,
      2,
      1e-12,
    ),
  );

  // 3. Low five.
  const low: IReads = reads("lowFive", ["initiator", "responder"], 0.6);
  TestValidator.predicate(
    "a low five meets palm up under palm down at the mean hip height",
    vclose(up(low.a, "initiator"), { x: 0, y: 1, z: 0 }, 1e-9) &&
      vclose(up(low.a, "responder"), { x: 0, y: -1, z: 0 }, 1e-9) &&
      nclose(
        low.a.frames.initiator!.position.y,
        (low.first.posture.root.y +
          tall.measure.hipHeight +
          low.second.posture.root.y +
          small.measure.hipHeight) /
          2,
        1e-9,
      ),
  );

  // 4. Hand kiss: the tall kisser bows to the small presenter's hand.
  const kiss: IReads = reads("kissHand", ["kisser", "presenter"], 1);
  const hips: IAutoMovieVector3 = kiss.first.bones.get("hips")!.worldPosition;
  const mouth: IAutoMovieMotionHumanBody["surfaces"]["regions"]["mouth"] =
    tall.surfaces.regions.mouth;
  const lips: IAutoMovieVector3 =
    AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePoint(
      mouth,
      kiss.first.bones.get(mouth.bone)!,
    );
  const kissed: IAutoMovieVector3 = kiss.a.frames.kisser!.position;
  TestValidator.predicate(
    "the kiss lies at the presenter's chest height on the kisser's bow sphere",
    nclose(
      kissed.y,
      kiss.second.posture.root.y + small.measure.chestHeight,
      1e-9,
    ) &&
      nclose(
        AutoMovieEngineVector3.distance(kissed, hips),
        AutoMovieEngineVector3.distance(lips, hips),
        1e-9,
      ),
  );

  // 5. Refusals.
  const apart: readonly IAutoMovieMotionMeetingRole[] = [
    role("initiator", "a", tall, 0, 0),
    role("responder", "b", small, 3, 180),
  ];
  const band: number =
    (apart[0]!.posture.root.y +
      tall.measure.waistHeight +
      apart[1]!.posture.root.y +
      small.measure.waistHeight) /
    2;
  const widest: number = apart.reduce(
    (sum: number, r: IAutoMovieMotionMeetingRole): number =>
      sum + Math.sqrt(reach(r) ** 2 - (band - shoulder(r).y) ** 2),
    0,
  );
  const far: AutoMovieMotionHumanRefusal | undefined = refusal(
    (): unknown => reads("handshake", ["initiator", "responder"], 3),
  );
  TestValidator.predicate(
    `a handshake 3 m apart is refused with reach on roles, within ${widest.toFixed(3)} m`,
    far?.kind === "reach" &&
      far.axis === "roles" &&
      far.feasible?.kind === "range" &&
      far.feasible.maximum !== null &&
      nclose(far.feasible.maximum, widest, 1e-9),
  );
  const unnamed: AutoMovieMotionHumanRefusal | undefined = refusal(
    (): unknown => reads("handshake", ["giver", "responder"], 0.9),
  );
  TestValidator.predicate(
    "a role the entry does not declare is refused with parameter",
    unnamed?.kind === "parameter" && unnamed.axis === "roles[0].name",
  );
}

/*
 * Both performers' reads of one meeting and their roles.
 */
interface IReads {
  /*
   * The first (tall) performer's read.
   */
  a: IAutoMovieMotionHumanMeeting.IShared;

  /*
   * The second (small) performer's read.
   */
  b: IAutoMovieMotionHumanMeeting.IShared;

  /*
   * The first performer's role.
   */
  first: IAutoMovieMotionMeetingRole;

  /*
   * The second performer's role.
   */
  second: IAutoMovieMotionMeetingRole;
}

/*
 * The refusal a call throws, if any.
 */
function refusal(
  call: () => unknown,
): AutoMovieMotionHumanRefusal | undefined {
  try {
    call();
  } catch (error: unknown) {
    if (error instanceof AutoMovieMotionHumanRefusal) return error;
    throw error;
  }
  return undefined;
}
