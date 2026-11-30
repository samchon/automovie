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
 * A fist bump's fist comes onto the shared contact and leaves it along the
 * contact's normal, so two fists meeting face to face never pass through each
 * other on the way in or out.
 *
 * Two average men stand 0.6 m apart facing each other; the initiator's
 * `highFive` with `kind: "fist"` is planned over the performance's own meeting
 * (`motionMeeting` over both roles). The contact point `P` and its outward
 * normal `n` are the initiator's shared frame.
 *
 * Scenarios:
 *
 * 1. Over the last 50 ms before `meet` the displayed fist lies within 2 mm of the
 *    line through `P` along `n`, behind the contact, and nears it
 *    monotonically.
 * 2. Over the first 50 ms after `rebound` it lies within 2 mm of the same line and
 *    draws back from the contact monotonically.
 */
export async function test_motions_touch_high_five_approach(): Promise<void> {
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
  const initiator: IAutoMovieMotionMeetingRole = role(
    "initiator",
    "a",
    { x: 0, y: 0, z: 0 },
    0,
  );
  const responder: IAutoMovieMotionMeetingRole = role(
    "responder",
    "b",
    { x: 0, y: 0, z: 0.6 },
    180,
  );
  const params: IAutoMovieMotionHumanHighFive.IParams = {
    partner: "b",
    kind: "fist",
  };
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHighFive.IParams> =
    motionActionContext(body, params, {
      subject: "a",
      posture: initiator.entry!.posture,
      meeting: (
        kind: IAutoMovieMotionMeetingKind,
        _role: string,
        _partner?: unknown,
        window?: IAutoMovieMotionMeeting.IWindow,
      ): IAutoMovieMotionMeeting =>
        motionMeeting(kind, [initiator, responder], { start: 0 }, window),
    });
  const plan: IAutoMovieMotionHumanActionPlan = highFive.plan(context);
  function second(name: string): number {
    const event: IAutoMovieMotionEvent | undefined = plan.events.find(
      (e: IAutoMovieMotionEvent): boolean => e.name === name,
    );
    if (event === undefined) throw new Error(`no ${name} event`);
    return event.share * plan.duration;
  }
  const meet: number = second("meet");
  const rebound: number = second("rebound");
  const shared: IAutoMovieMotionHumanMeeting.IShared =
    AutoMovieMotionHumanMeeting.share(context, {
      kind: "fistBump",
      roles: [
        { name: "initiator", subject: "a", side: "right" },
        { name: "responder", subject: "b", side: "right" },
      ],
    });
  const P: IAutoMovieVector3 = shared.frames.initiator!.position;
  const n: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    shared.frames.initiator!.rotation,
    { x: 0, y: 1, z: 0 },
  );
  // The fist's offset from the contact: along the normal (negative behind it)
  // and across it.
  function fist(seconds: number): { along: number; across: number } {
    const point: IAutoMovieVector3 = HumanHand.frame(
      body,
      poseBones(body, resolveHumanPosture(body, plan.posture(seconds))),
      "right",
      "fist",
    ).point;
    const d: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(point, P);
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
  }
  const steps: number[] = [0, 0.01, 0.02, 0.03, 0.04, 0.05];

  // 1. The way in.
  const before = steps.map((s: number) => fist(meet - 0.05 + s));
  TestValidator.predicate(
    "the fist comes onto the contact along its normal",
    before.every((r) => r.across <= 0.002 && r.along <= 0.002) &&
      before.every((r, i) => i === 0 || r.along >= before[i - 1]!.along - 1e-6),
  );

  // 2. The way out.
  const after = steps.map((s: number) => fist(rebound + s));
  TestValidator.predicate(
    "the fist leaves the contact along its normal",
    after.every((r) => r.across <= 0.002 && r.along <= 0.002) &&
      after.every((r, i) => i === 0 || r.along <= after[i - 1]!.along + 1e-6),
  );
}
