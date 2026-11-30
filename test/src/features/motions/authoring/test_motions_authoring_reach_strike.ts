import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanReach,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanVariation } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanVariation";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * A strike meets its goal at its speed along its direction and follows
 * through, the effector's speed rising and falling on minimum-jerk profiles.
 *
 * On a trained m-average performer standing facing +Z, the right fist struck
 * at a world point 0.5 m ahead of the right shoulder at 5 m/s along +Z, with a
 * 0.1 m follow-through, from `start` through `contact` to `end` of a reach's
 * phases (0.4 s approach, 0.3 s hold, 0.4 s release):
 *
 * 1. The wrist's goal moves at 5 m/s along +Z at the contact, by central
 *    differences of the written goal.
 * 2. It ends the follow-through 0.1 m along +Z from where it is at the
 *    contact, and stands still there.
 * 3. It winds up behind the contact by the speed times half the rise, the
 *    rise the shorter of half the time to the contact and the fist's travel
 *    to the target over the speed, times the path's gain, the first of the
 *    limb's three channels as the performer recruits them; the part reports
 *    that recruitment's readings. With a wind-up attitude, the fist keeps its
 *    point on the path at the contact while the hand's turn has gone only
 *    the attitude channel's gain of the way to the goal's.
 * 4. With an impact share of 0.78, the wrist meets the contact at 5 m/s past
 *    a peak of 5 / 0.78 m/s before it, and comes to rest 0.1 m past the
 *    contact.
 * 5. The part writes the right arm alone and emits `contact` at the contact's
 *    share of the phases.
 * 6. A stated speed that is not positive, or a follow-through too long to slow
 *    before `end`, is refused with `parameter` on `drive.speed` and on
 *    `follow`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the contact speed, the follow-through, the wind-up, the part's shape and the refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Builds the strike through the owner and reads its primitive's written goals.
 * @evidence contracts/development/testing.md#independent-expectations The speed rise v·(10u³−15u⁴+6u⁵) covers v·T/2, so the wind-up and the follow-through distances are fixed by hand.
 */
export async function test_motions_authoring_reach_strike(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
    context,
    { approach: 0.4, hold: 0.3, release: 0.4 },
  );
  const shoulder: IAutoMovieVector3 = poseBones(body, context.entry.pose).get(
    "rightUpperArm",
  )!.worldPosition;
  const target: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: {
      position: { x: shoulder.x, y: shoulder.y, z: shoulder.z + 0.5 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
  };
  const props: IAutoMovieMotionHumanReach.IStrike<string> = {
    phases,
    limb: "rightArm",
    side: "right",
    goal: {
      effector: { type: "hand", side: "right", surface: "fist" },
      target,
      align: "frame",
    },
    drive: { type: "speed", speed: 5 },
    through: { x: 0, y: 0, z: 1 },
    follow: 0.1,
    from: "start",
    at: "contact",
    to: "end",
  };
  const part: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanReach.strike(context, props);
  function wrist(seconds: number): IAutoMovieVector3 {
    return part.primitives[0]!.write(entry, seconds).limbs!.rightArm!.point;
  }
  const at: number = phases.at("contact");
  const h: number = 1e-4;
  const velocity: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.subtract(wrist(at + h), wrist(at - h)),
    1 / (2 * h),
  );
  TestValidator.predicate(
    "the wrist runs at 5 m/s along +Z at the contact",
    Math.abs(velocity.z - 5) < 1e-3 &&
      Math.abs(velocity.x) < 1e-6 &&
      Math.abs(velocity.y) < 1e-6,
  );
  const fall: number = (2 * 0.1) / 5;
  const past: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    wrist(at + fall),
    wrist(at),
  );
  TestValidator.predicate(
    "the follow-through ends 0.1 m past the contact and stands there",
    nclose(past.z, 0.1) &&
      Math.abs(past.x) < 1e-9 &&
      Math.abs(past.y) < 1e-9 &&
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(
          wrist(at + fall + 1e-3),
          wrist(at + fall),
        ),
      ) < 1e-6,
  );
  const travel: number = AutoMovieMotionHumanReach.measure(context, {
    limb: "rightArm",
    side: "right",
    target,
    seconds: at,
    effector: props.goal.effector,
  }).travel;
  // The limb's three channels (path, swivel, attitude) recruited at the
  // performer's skill; the path is the first.
  const coordinated = AutoMovieMotionHumanVariation.coordination(context, {
    segments: 3,
    seconds: at - phases.at("start"),
  });
  const rise: number =
    Math.min((at - phases.at("start")) / 2, travel / 5) *
    coordinated.gains[0]!;
  const turned = AutoMovieEngineQuaternion.fromAxisAngle({ x: 1, y: 0, z: 0 }, 30);
  const wound: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanReach.strike(context, {
      ...props,
      windup: { rotation: turned },
    });
  const plain = part.primitives[0]!.write(entry, at).limbs!.rightArm!;
  const staged = wound.primitives[0]!.write(entry, at).limbs!.rightArm!;
  function surface(goal: typeof plain): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      goal.point,
      AutoMovieEngineQuaternion.rotateVector(goal.rotation!, goal.contact!),
    );
  }
  const expected = AutoMovieEngineQuaternion.slerp(
    turned,
    plain.rotation!,
    coordinated.gains[2]!,
  );
  TestValidator.predicate(
    "a wind-up attitude turns by its channel's gain and keeps the fist on the path",
    AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(surface(staged), surface(plain)),
    ) < 1e-9 &&
      Math.abs(
        Math.abs(
          staged.rotation!.x * expected.x +
            staged.rotation!.y * expected.y +
            staged.rotation!.z * expected.z +
            staged.rotation!.w * expected.w,
        ) - 1,
      ) < 1e-9,
  );
  TestValidator.predicate(
    "the part reports the chain's recruitment",
    coordinated.uses.every((use) =>
      (part.variations ?? []).some((reported) => reported.key === use.key),
    ),
  );
  const behind: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    wrist(at - rise),
    wrist(at),
  );
  TestValidator.predicate(
    "the wind-up lies the speed times half the rise behind the contact",
    nclose(behind.z, -(5 * rise) / 2),
  );
  TestValidator.predicate(
    "the part writes the right arm and emits contact",
    part.primitives.length === 1 &&
      JSON.stringify(part.primitives[0]!.channels) ===
        JSON.stringify(["rightArm"]) &&
      part.events.length === 1 &&
      part.events[0]!.name === "contact" &&
      nclose(part.events[0]!.share, at / phases.duration),
  );
  const landing: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanReach.strike(context, { ...props, impact: 0.78 });
  function landed(seconds: number): IAutoMovieVector3 {
    return landing.primitives[0]!.write(entry, seconds).limbs!.rightArm!.point;
  }
  function speedAt(seconds: number): number {
    return (landed(seconds + h).z - landed(seconds - h).z) / (2 * h);
  }
  let peak: number = 0;
  let peakAt: number = 0;
  for (let s: number = at - 0.3; s <= at + 0.1; s += 1e-4) {
    const v: number = speedAt(s);
    if (v > peak) {
      peak = v;
      peakAt = s;
    }
  }
  let stopped: number = at;
  while (speedAt(stopped) > 1e-6 && stopped < phases.duration) stopped += 1e-4;
  TestValidator.predicate(
    "a strike landing at 0.78 of its peak meets the contact at 5 m/s past a 5/0.78 m/s peak and runs on its follow-through",
    Math.abs(speedAt(at) - 5) < 1e-3 &&
      Math.abs(peak - 5 / 0.78) < 1e-2 &&
      peakAt < at &&
      Math.abs(landed(stopped).z - landed(at).z - 0.1) < 1e-4,
  );
  TestValidator.predicate(
    "a stated speed that is not positive is refused on drive.speed",
    refused(
      () =>
        AutoMovieMotionHumanReach.strike(context, {
          ...props,
          drive: { type: "speed", speed: 0 },
        }),
      "drive.speed",
    ),
  );
  TestValidator.predicate(
    "a follow-through too long to slow before the end is refused on follow",
    refused(
      () => AutoMovieMotionHumanReach.strike(context, { ...props, follow: 5 }),
      "follow",
    ),
  );
}

function refused(run: () => unknown, axis: string): boolean {
  try {
    run();
    return false;
  } catch (error) {
    return (
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "parameter" &&
      error.axis === axis
    );
  }
}
