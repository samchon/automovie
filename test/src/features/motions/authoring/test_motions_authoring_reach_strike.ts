import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanVariation,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { qclose } from "../../internal/qclose";
import { vclose } from "../../internal/vclose";

/**
 * A prepared strike places its contact, wind-up and follow-through at the
 * prescribed keys and carries its hand attitude separately from position.
 *
 * Scenarios:
 *
 * 1. A target within reach takes one right arm track and meets the fist at
 *    the fixed contact time, with the fist's normal along +Y. No lean or step
 *    is needed. For a 5 m/s drive, the wind-up and follow-through displacements
 *    are half the drive times their durations. The prepared pass key has a
 *    tangent of 2.5 m/s along +Z, the shared secant of those two segments.
 *    The wind-up and follow-through are stop keys.
 * 2. A wound hand turns by the attitude channel's gain while its fist stays
 *    on the target. The part reports the coordination draws.
 * 3. An impact at 0.78 of peak places the wind-up and follow-through keys
 *    around the fixed contact, at the times and distances derived from
 *    minimum-jerk travel. The follow-through ends at rest 0.1 m past contact.
 * 4. A zero stated speed and an oversized follow-through give typed
 *    parameter refusals on their respective inputs.
 *
 * Open evidence obligation for the original speed profile: witness a 5 m/s
 * +Z contact velocity in both cases, the minimum-jerk rise and fall, and a
 * peak of 5 / 0.78 m/s before contact in the impact case. Reach prepares the
 * run's boundary positions and a fitted pass tangent, so those keys cannot
 * establish the original continuous profile. The stop key witnesses rest
 * at the stop instant. The original displacement bound of 1 micrometre
 * over the following millisecond on the written goal also remains open.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify the scope of the prepared keys, contact, attitude and refusals and record the open speed-profile obligation.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public reach measurement and strike part on a stored body.
 * @evidence contracts/development/testing.md#independent-expectations Derives the tangent and boundary displacements from the requested drive and the travel equations, and places the fist from the rig's socket.
 */
export async function test_motions_authoring_reach_strike(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      posture: {
        root: { x: 0, y: body.measure.hipHeight, z: 0 },
        yaw: 0,
        pitch: 0,
        roll: 0,
        joints: {},
        limbs: {},
      },
    },
  );
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "approach", length: 0.4, fixed: true, event: false },
      { name: "contact", length: 0.3, fixed: true, event: false },
      { name: "release", length: 0.4, fixed: true, event: false },
    ],
  });
  const at: number = phases.time("contact");
  const start: number = phases.time("start");
  const end: number = phases.time("end");
  const shoulder: IAutoMovieVector3 = body.poseResolution
    .prepareBones(["rightUpperArm"])
    .map(context.entry.pose)[AutoMovieEngineBoneIndex.rightUpperArm]!
    .worldPosition;
  const target: IAutoMovieMotionFrameTargetWorld = {
    type: "world",
    transform: {
      position: { x: shoulder.x, y: shoulder.y - 0.23, z: shoulder.z + 0.28 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
  };
  const speed: number = 5;
  const props: IAutoMovieMotionHumanReach.IStrike<string> = {
    phases,
    limb: "rightArm",
    side: "right",
    goal: {
      effector: { type: "hand", side: "right", surface: "fist" },
      target,
      align: "frame",
    },
    drive: { type: "speed", speed },
    through: { x: 0, y: 0, z: 1 },
    follow: 0.1,
    start: "start",
    time: "contact",
    end: "end",
  };
  const part: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanReach.strike(context, props);
  const limb: IAutoMovieMotionHumanPreparedLimb = strikeLimb(part);
  const hit: number = limb.position.times.indexOf(at);
  const { point: fistOffset, normal: fistNormal } =
    body.surfaces.sockets.fistRight;
  const reach: IAutoMovieMotionHumanReach.IMeasured =
    AutoMovieMotionHumanReach.prepareMeasure(context, {
      limb: props.limb,
      side: props.side,
      target,
      effector: props.goal.effector,
    })(at);
  const fall: number = (2 * props.follow) / speed;
  const duration: number = at - start;
  const coordinated = AutoMovieMotionHumanVariation.coordination(context, {
    segments: 3,
    duration,
  });
  const travel: number = AutoMovieEngineVector3.distance(
    AutoMovieMotionHumanHandFrame.prepareOfPose(body, "right", "fist")(
      context.entry.pose,
    ).point,
    target.transform.position,
  );
  TestValidator.predicate(
    "one right arm track hits at 0.4 seconds without lean or step",
    part.tracks.length === 1 &&
      limb.limb === "rightArm" &&
      at === 0.4 &&
      hit > 0 &&
      limb.rotation.times[hit] === at &&
      limb.position.times.at(-1) === end &&
      reach.lean === 0 &&
      reach.step === 0 &&
      part.events.length === 1 &&
      part.events[0]!.name === "contact" &&
      nclose(part.events[0]!.ratio, at / phases.end),
  );
  const contact: IAutoMovieVector3 = positionCoefficient(limb, hit, 0);
  const rotation: IAutoMovieQuaternion = rotationAtKey(limb, hit);
  TestValidator.predicate(
    "the fist sits on the target with its normal along +Y",
    vclose(
      fistPoint(contact, rotation, fistOffset),
      target.transform.position,
    ) &&
      vclose(AutoMovieEngineQuaternion.rotateVector(rotation, fistNormal), {
        x: 0,
        y: 1,
        z: 0,
      }),
  );
  TestValidator.predicate(
    "the contact tangent is the shared half-drive secant in the prepared curve",
    vclose(positionCoefficient(limb, hit, 1), { x: 0, y: 0, z: speed / 2 }),
  );
  const windup: number =
    Math.min(duration / 2, travel / speed) * coordinated.gains[0]!;
  const stopped: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  TestValidator.predicate(
    "the wind-up and follow-through stop on the drive line",
    nclose(limb.position.times[hit - 1]!, at - windup) &&
      vclose(
        AutoMovieEngineVector3.subtract(
          positionCoefficient(limb, hit - 1, 0),
          contact,
        ),
        { x: 0, y: 0, z: -(speed * windup) / 2 },
      ) &&
      vclose(positionCoefficient(limb, hit - 1, 1), stopped) &&
      nclose(limb.position.times[hit + 1]!, at + fall) &&
      vclose(
        AutoMovieEngineVector3.subtract(
          positionCoefficient(limb, hit + 1, 0),
          contact,
        ),
        { x: 0, y: 0, z: props.follow },
      ) &&
      vclose(positionCoefficient(limb, hit + 1, 1), stopped),
  );

  const turned: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(30);
  const wound: IAutoMovieMotionHumanPreparedLimb = strikeLimb(
    AutoMovieMotionHumanReach.strike(context, {
      ...props,
      windup: { rotation: turned },
    }),
  );
  const woundHit: number = wound.position.times.indexOf(at);
  const expected: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareSlerp(
    turned,
    rotation,
  )(coordinated.gains[2]!);
  const woundRotation: IAutoMovieQuaternion = rotationAtKey(wound, woundHit);
  const woundContact: IAutoMovieVector3 = positionCoefficient(wound, woundHit, 0);
  TestValidator.predicate(
    "the attitude gain turns the hand while the fist stays on the target",
    woundHit > 0 &&
      wound.rotation.times[woundHit] === at &&
      qclose(woundRotation, expected, 1e-9) &&
      vclose(
        fistPoint(woundContact, woundRotation, fistOffset),
        target.transform.position,
        1e-9,
      ) &&
      coordinated.uses.every((use) =>
        part.variations.some((reported) => reported.key === use.key),
      ),
  );

  const impact: number = 0.78;
  const landing: IAutoMovieMotionHumanPreparedLimb = strikeLimb(
    AutoMovieMotionHumanReach.strike(context, { ...props, impact }),
  );
  const landedHit: number = landing.position.times.indexOf(at);
  const fraction: number = (1 + Math.sqrt(1 - Math.sqrt(impact))) / 2;
  const covered: number =
    fraction ** 3 * (10 - 15 * fraction + 6 * fraction ** 2);
  const distance: number = props.follow / (1 - covered);
  const transit: number = (1.875 * distance * impact) / speed;
  const landedContact: IAutoMovieVector3 = positionCoefficient(
    landing,
    landedHit,
    0,
  );
  TestValidator.predicate(
    "the impact share places the two boundary keys around the exact hit",
    landedHit > 0 &&
      landing.rotation.times[landedHit] === at &&
      vclose(
        fistPoint(landedContact, rotationAtKey(landing, landedHit), fistOffset),
        target.transform.position,
      ) &&
      nclose(landing.position.times[landedHit - 1]!, at - fraction * transit) &&
      nclose(
        landing.position.times[landedHit + 1]!,
        at + (1 - fraction) * transit,
      ) &&
      vclose(
        AutoMovieEngineVector3.subtract(
          positionCoefficient(landing, landedHit - 1, 0),
          landedContact,
        ),
        { x: 0, y: 0, z: -distance * covered },
      ) &&
      vclose(
        AutoMovieEngineVector3.subtract(
          positionCoefficient(landing, landedHit + 1, 0),
          landedContact,
        ),
        { x: 0, y: 0, z: props.follow },
      ) &&
      vclose(positionCoefficient(landing, landedHit + 1, 1), stopped),
  );
  const speedRefusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanReach.strike(context, {
        ...props,
        drive: { type: "speed", speed: 0 },
      }),
  );
  const followRefusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => AutoMovieMotionHumanReach.strike(context, { ...props, follow: 5 }),
  );
  TestValidator.predicate(
    "zero drive speed is refused",
    speedRefusal?.kind === "parameter" && speedRefusal.axis === "drive.speed",
  );
  TestValidator.predicate(
    "a follow-through beyond the return is refused",
    followRefusal?.kind === "parameter" && followRefusal.axis === "follow",
  );
}

function strikeLimb(
  part: IAutoMovieMotionHumanPreparedPart,
): IAutoMovieMotionHumanPreparedLimb {
  const track = part.tracks[0];
  if (track?.type !== "limb") throw new Error("Expected a strike limb track");
  return track;
}

function positionCoefficient(
  limb: IAutoMovieMotionHumanPreparedLimb,
  key: number,
  power: 0 | 1,
): IAutoMovieVector3 {
  const { coefficients, degree } = limb.position;
  const stride: number = degree + 1;
  const offset: number = 3 * key * stride + power;
  return {
    x: coefficients[offset]!,
    y: coefficients[offset + stride]!,
    z: coefficients[offset + 2 * stride]!,
  };
}

function rotationAtKey(
  limb: IAutoMovieMotionHumanPreparedLimb,
  key: number,
): IAutoMovieQuaternion {
  const origins: readonly number[] = limb.rotation.origins!;
  const offset: number = 4 * key;
  return {
    x: origins[offset]!,
    y: origins[offset + 1]!,
    z: origins[offset + 2]!,
    w: origins[offset + 3]!,
  };
}

function fistPoint(
  wrist: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  offset: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    wrist,
    AutoMovieEngineQuaternion.rotateVector(rotation, offset),
  );
}
