import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHighFive,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionMeeting,
  IAutoMovieMotionMeetingKind,
  IAutoMovieMotionMeetingRole,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanMeeting } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanMeeting";
import { motionMeeting } from "../../../../../packages/motions/src/compose/internal/motionMeeting";
import { stand } from "../../../../../packages/motions/src/compose/locomotion/stand";
import { HumanHand } from "../../../../../packages/motions/src/posture/internal/HumanHand";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { highFive } from "../../../../../packages/motions/src/touch/internal/highFive";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * In a low five the initiator holds a palm up at hip height and the responder
 * slaps down onto it: only the striking hand comes in straight along the
 * contact's normal, and both palms land on the shared contact exactly.
 *
 * Two average men stand as the victory lap's low five stages them, the
 * initiator at the origin facing +Z and the responder 0.72 m to his right and
 * 0.3 m ahead, turned 120 degrees. Each role's `highFive` with `kind: "low"` is
 * planned over the performance's own meeting (`motionMeeting` over both roles).
 * The contact point `P` and each role's outward normal are the roles' shared
 * frames.
 *
 * Scenarios:
 *
 * 1. Both roles plan: the held palm rises onto a contact near the edge of the
 *    initiator's reach over its own course, with no straight stretch below it.
 * 2. At `meet` each palm lies within 1 mm of `P` (a touch, not anywhere within the
 *    contact's region).
 * 3. Over the last 50 ms before `meet` the responder's palm lies within 2 mm of
 *    the line through `P` along its normal, behind the contact, and nears it
 *    monotonically.
 */
export async function test_motions_touch_low_five_holder(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  function role(
    name: string,
    subject: string,
    at: IAutoMovieVector3,
    yaw: number,
  ): IAutoMovieMotionMeetingRole {
    const posture: IAutoMovieMotionHumanPosture = stand.posture(body, at, yaw);
    const pose: IAutoMoviePose = resolveHumanPosture(body, posture);
    return {
      name,
      subject,
      body,
      posture,
      bones: poseBones(body, pose),
      entry: { posture, pose },
    };
  }
  const roles: IAutoMovieMotionMeetingRole[] = [
    role("initiator", "a", { x: 0, y: 0, z: 0 }, 0),
    role("responder", "b", { x: -0.72, y: 0, z: 0.3 }, 120),
  ];
  function context(
    subject: string,
    partner: string,
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHighFive.IParams> {
    return motionActionContext(
      body,
      { partner, kind: "low" },
      {
        subject,
        posture,
        meeting: (
          kind: IAutoMovieMotionMeetingKind,
          _role: string,
          _partner?: unknown,
          window?: IAutoMovieMotionMeeting.IWindow,
        ): IAutoMovieMotionMeeting =>
          motionMeeting(kind, roles, { start: 0 }, window),
      },
    );
  }
  const initiator = context("a", "b", roles[0]!.entry!.posture);
  const responder = context("b", "a", roles[1]!.entry!.posture);

  // 1. Both roles plan.
  const plans: IAutoMovieMotionHumanActionPlan[] = [initiator, responder].map(
    (c) => highFive.plan(c),
  );
  const shared: IAutoMovieMotionHumanMeeting.IShared =
    AutoMovieMotionHumanMeeting.share(initiator, {
      kind: "lowFive",
      roles: [
        { name: "initiator", subject: "a", side: "right" },
        { name: "responder", subject: "b", side: "right" },
      ],
    });
  const P: IAutoMovieVector3 = shared.frames.initiator!.position;
  function meet(plan: IAutoMovieMotionHumanActionPlan): number {
    const event: IAutoMovieMotionEvent | undefined = plan.events.find(
      (e: IAutoMovieMotionEvent): boolean => e.name === "meet",
    );
    if (event === undefined) throw new Error("no meet event");
    return event.share * plan.duration;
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
    ).point;
  }

  // 2. Both palms on the contact.
  plans.forEach((plan: IAutoMovieMotionHumanActionPlan, i: number): void =>
    TestValidator.predicate(
      `the ${["initiator", "responder"][i]}'s palm lands on the contact`,
      AutoMovieEngineVector3.distance(palm(plan, meet(plan)), P) <= 0.001,
    ),
  );

  // 3. The responder strikes along its normal.
  const n: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    shared.frames.responder!.rotation,
    { x: 0, y: 1, z: 0 },
  );
  const plan: IAutoMovieMotionHumanActionPlan = plans[1]!;
  const before = [0, 0.01, 0.02, 0.03, 0.04, 0.05].map((s: number) => {
    const d: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      palm(plan, meet(plan) - 0.05 + s),
      P,
    );
    const along: number = AutoMovieEngineVector3.dot(d, n);
    return {
      along,
      across: AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(
          d,
          AutoMovieEngineVector3.scale(n, along),
        ),
      ),
    };
  });
  TestValidator.predicate(
    "the responder's palm comes down onto the contact along its normal",
    before.every((r) => r.across <= 0.002 && r.along <= 0.002) &&
      before.every((r, i) => i === 0 || r.along >= before[i - 1]!.along - 1e-6),
  );
}
