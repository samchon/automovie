import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPolo,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../../authoring/AutoMovieMotionHumanBend";
import { AutoMovieMotionHumanTrunk } from "../../../authoring/AutoMovieMotionHumanTrunk";
import { HUMAN_TRUNK_POSE_CHEST } from "../../../compose/internal/HUMAN_TRUNK_POSE_CHEST";
import { trajectoryArmGoal } from "../../../compose/internal/trajectoryArmGoal";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_BONES_RIGHT_SHOULDER } from "../../body-kinematics/HUMAN_BONES_RIGHT_SHOULDER";
import { HumanHand } from "../../../posture/internal/HumanHand";
import { humanPostureHeading } from "../../../posture/internal/humanPostureHeading";
import { prepareMixHumanPosture } from "../../../posture/internal/prepareMixHumanPosture";
import { preparePoseBones } from "../../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../../posture/internal/prepareResolveHumanPosture";
import { prepareStrikingHeldGoal } from "../../striking-held/prepareStrikingHeldGoal";
import { readStrikingHeldGrips } from "../../striking-held/readStrikingHeldGrips";
import { readStrikingHeldProps } from "../../striking-held/readStrikingHeldProps";
import { readStrikingHeldTool } from "../../striking-held/readStrikingHeldTool";
import {
  HumanMountedFrame,
  type IHumanMountedFrameReader,
  humanMountedFrameMove,
  HUMAN_MOUNTED_FRAME_LOCAL,
  humanMountedFrameTraced,
} from "./HumanMountedFrame";
import {
  HUMAN_POLO_FORM_TURN,
  HUMAN_POLO_FORM_RISE,
  HUMAN_POLO_FORM_PITCH,
  HUMAN_POLO_FORM_ELBOW,
  HUMAN_POLO_FORM_DEVIATION,
  HUMAN_POLO_FORM_PHASES,
  HUMAN_POLO_FORM_FINISH,
  HUMAN_POLO_FORM_TOP,
  HUMAN_POLO_FORM_AXES,
  HUMAN_POLO_FORM_HIT,
} from "./HumanPoloForm";
import {
  HumanPoloHand,
  type IHumanPoloHandHand,
  type IHumanPoloHandPlanar,
  humanPoloHandPlanar,
  humanPoloHandDeviation,
  type IHumanPoloHandPlane,
  prepareHumanPoloHandPlace,
  type IHumanPoloHandStation,
} from "./HumanPoloHand";
import { humanPoloTimetable, type IHumanPoloTimetableTimetable } from "./humanPoloTimetable";

/*
 * A polo stroke from the saddle (`IAutoMovieMotionHumanPolo`): carried on the
 * saddle, the rider rises in the stirrups and turns the shoulders toward the
 * swing's side; the arm and the held mallet turn as one about the right
 * shoulder in the plane through the ball and the horse's level heading, the
 * mallet at the angle the grip and the wrist's deviation give, from the carry
 * and the cocked top of the backswing, the arm short of straight up along the
 * upright trunk, down through the ball at the contact, the rider leaning out
 * over the side as it comes down, and on to the finish; the ball is launched
 * along the swing at the contact. Register `HumanPolo` to use it.
 */
export const HumanPolo: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanPolo.IPolo> =
  {
    name: "polo",
    interrupts: {},
    plan: planHumanPolo,
  };

/*
 * The law's context.
 */
type Context =
  IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPolo.IPolo>;

/*
 * Admit the stroke, lay the swing's plane at the contact, then sample.
 */
function planHumanPolo(context: Context): IAutoMovieMotionHumanActionPlan {
  const params: IAutoMovieMotionHumanPolo.IPolo = context.params;
  const entered: IAutoMovieMotionHumanBase = context.entry.base;
  if (entered.kind !== "seated")
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "base",
      value: entered.kind,
      feasible: { kind: "alternatives", values: ["ride", "mounted"] },
      reason: `a polo stroke is made from the saddle, and the performer is ${entered.kind}`,
      fix: "ride the horse first",
    });
  const timetable: IHumanPoloTimetableTimetable = humanPoloTimetable(params);
  const { lean, speed, contact } = timetable;

  const support: IAutoMovieMotionHumanPropReader = context.prop(params.on);
  const carrier: IHumanMountedFrameReader = HumanMountedFrame(
    support,
    params.on,
    params.frame,
  );
  const origin: IAutoMovieRigidTransform = carrier(context.offset);
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const tool: IAutoMovieMotionHumanStrikingHeld.ITool = readStrikingHeldTool(
    context,
    "right",
    params.mallet,
    { tip: "head", edge: "face" },
  );

  // The ball at the contact, in the carrier contact's frame.
  const sign: -1 | 1 = params.side === "offside" ? -1 : 1;
  const local: IAutoMovieMotionHumanPosture = humanMountedFrameMove(
    entry,
    origin,
    HUMAN_MOUNTED_FRAME_LOCAL,
  );
  const struck: number = context.offset + contact;
  const atContact: IAutoMovieRigidTransform = carrier(struck);
  const ballWorld: IAutoMovieVector3 = context
    .prop(params.ball)
    .frame(struck).position;
  const ball: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(atContact.rotation),
    AutoMovieEngineVector3.subtract(ballWorld, atContact.position),
  );

  // The rider rises, pitches forward, turns the shoulders toward the swing's side (positive turns toward the left) and leans out until the right shoulder is over the ball's line, at most the admitted lean: the swing then turns in an upright plane outside the horse, the arm beside the trunk.
  const m = context.body.measure;
  const turn: number = sign * HUMAN_POLO_FORM_TURN;
  const chest: readonly [number, number, number] = local.joints.chest ?? [
    0, 0, 0,
  ];
  const spine: readonly [number, number, number] = local.joints.spine ?? [
    0, 0, 0,
  ];
  const risen: IAutoMovieVector3 = AutoMovieEngineVector3.add(local.root, {
    x: 0,
    y: HUMAN_POLO_FORM_RISE,
    z: 0,
  });
  const pitched: number = local.pitch + HUMAN_POLO_FORM_PITCH;
  const turned: IAutoMovieMotionHumanPosture["joints"] = {
    ...local.joints,
    chest: [chest[0], chest[1], chest[2] + HUMAN_TRUNK_POSE_CHEST * turn],
    spine: [spine[0], spine[1], spine[2] + (1 - HUMAN_TRUNK_POSE_CHEST) * turn],
  };
  const posed = (degrees: number): IAutoMovieMotionHumanPosture => ({
    ...local,
    root: risen,
    pitch: pitched,
    roll: local.roll - sign * degrees,
    joints: turned,
  });
  // The right shoulder joint where the upright, turned trunk places it: the posture resolved for the upper arm alone, its arms' goals left out. The lean tips the whole body about its root, so a leaned shoulder is that joint turned with it.
  const upright: IAutoMovieMotionHumanPosture = posed(0);
  const raisedShoulder: IAutoMovieVector3 = preparePoseBones(
    context.body,
    HUMAN_BONES_RIGHT_SHOULDER,
  )(
    prepareResolveHumanPosture(context.body, HUMAN_BONES_RIGHT_SHOULDER)({
      ...upright,
      limbs: {},
    }).pose,
  )[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
  const unturned: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    humanPostureHeading(upright),
  );
  const lever: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    raisedShoulder,
    upright.root,
  );
  const shoulderAt = (degrees: number): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      upright.root,
      AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.multiply(
          humanPostureHeading(posed(degrees)),
          unturned,
        ),
        lever,
      ),
    );
  // The hand's own frame at rest, the held mallet as the grip holds it, and the head from the wrist in that frame.
  const hand: IHumanPoloHandHand = HumanPoloHand(context.body, "right", tool);
  // The wrist stands the arm's reach at the elbow's flexion from the shoulder; the swing's centre is set off the plane by the head's own offset across the hand, so the head turns in the plane through the ball.
  const reach: number = Math.sqrt(
    m.upperArm * m.upperArm +
      m.forearm * m.forearm +
      2 *
        m.upperArm *
        m.forearm *
        Math.cos((HUMAN_POLO_FORM_ELBOW * Math.PI) / 180),
  );
  const d: number = Math.sqrt(
    Math.max(0, reach * reach - hand.across * hand.across),
  );
  // The contact's deviation: the head as far from the shoulder as the ball, a closed form (`HumanPoloHand.deviation`).
  function distanceAt(deviation: number): number {
    const p: IHumanPoloHandPlanar = humanPoloHandPlanar(hand, d, deviation);
    return Math.hypot(p.outward, p.sideways);
  }
  const radialEnd: number = (-HUMAN_POLO_FORM_DEVIATION.radial * Math.PI) / 180;
  const radialReach: number = distanceAt(radialEnd);
  const ulnarEnd: number = (HUMAN_POLO_FORM_DEVIATION.ulnar * Math.PI) / 180;
  // The shoulder's reach out over the side grows with the lean: bisect for the least lean whose shoulder meets the ball's line and brings the ball within the mallet head's longest reach, or take the most admitted.
  const leaning: number = AutoMovieMotionHumanTrunk.lateralReach({
    shoulder: shoulderAt,
    target: ball,
    side: sign,
    reach: radialReach,
    limit: lean,
  });
  const shoulder: IAutoMovieVector3 = shoulderAt(leaning);

  // The swing's plane: through the leaned shoulder and the ball, holding the horse's level heading.
  const toBall: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    ball,
    shoulder,
  );
  const radius: number = AutoMovieEngineVector3.length(toBall);
  const u: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(toBall);
  const forward: IAutoMovieVector3 = {
    x: 0,
    y: 0,
    z: params.stroke === "forehand" ? 1 : -1,
  };
  const w: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(
      forward,
      AutoMovieEngineVector3.scale(u, AutoMovieEngineVector3.dot(forward, u)),
    ),
  );
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.cross(u, w);

  const found: number | null = humanPoloHandDeviation(hand, d, radius);
  if (found === null || found < radialEnd || found > ulnarEnd)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "ball",
      value: radius,
      feasible: {
        kind: "range",
        minimum: distanceAt(ulnarEnd),
        maximum: radialReach,
        unit: "m",
      },
      reason: `the ball lies ${radius.toFixed(3)} m from the leaned shoulder, where the mallet's head reaches only ${distanceAt(ulnarEnd).toFixed(3)} to ${radialReach.toFixed(3)} m within the wrist's deviation`,
      fix: "ride the horse closer to the ball, or lean further out",
    });
  const deviated: number = found;

  // The instants, the head's angle and the wrist's deviation between them.
  const { takeAway, top, finish, end } = timetable;

  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const prepareRatio =
    (start: number, end: number): ((t: number) => number) =>
    (t: number): number =>
      share(Math.min(1, Math.max(0, (t - start) / (end - start))));
  const takingAway: (t: number) => number = prepareRatio(takeAway, top);
  const downswing: (t: number) => number = prepareRatio(top, contact);
  const followThrough: (t: number) => number = prepareRatio(contact, finish);
  const leaningIn: (t: number) => number = prepareRatio(
    takeAway - HUMAN_POLO_FORM_PHASES.lean,
    takeAway,
  );
  const settling: (t: number) => number = prepareRatio(
    finish,
    finish + HUMAN_POLO_FORM_PHASES.settle,
  );
  // The arm's angle in the plane: still at the carry and the top, short of straight up along the upright trunk, then down through the contact, where the head meets the ball, on to the finish; the rider leans out over the downswing.
  const struckAt: IHumanPoloHandPlanar = humanPoloHandPlanar(
    hand,
    d,
    deviated,
  );
  const contactArm: number = -Math.atan2(struckAt.sideways, struckAt.outward);
  const finishArm: number = contactArm + (HUMAN_POLO_FORM_FINISH * Math.PI) / 180;
  const raisedTurn: IAutoMovieQuaternion = humanPostureHeading(upright);
  const tilt: number = (HUMAN_POLO_FORM_TOP * Math.PI) / 180;
  const raised: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.scale(
      AutoMovieEngineQuaternion.rotateVector(raisedTurn, HUMAN_POLO_FORM_AXES.up),
      Math.cos(tilt),
    ),
    AutoMovieEngineVector3.scale(
      AutoMovieEngineQuaternion.rotateVector(
        raisedTurn,
        HUMAN_POLO_FORM_AXES.ahead,
      ),
      Math.sin(tilt),
    ),
  );
  const lifted: number = Math.atan2(
    AutoMovieEngineVector3.dot(raised, w),
    AutoMovieEngineVector3.dot(raised, u),
  );
  const topArm: number = lifted > contactArm ? lifted - 2 * Math.PI : lifted;
  const armAt = (t: number): number => {
    if (t < top) return topArm;
    if (t < contact) return topArm + (contactArm - topArm) * downswing(t);
    return contactArm + (finishArm - contactArm) * followThrough(t);
  };
  const rolled = (t: number): number => leaning * downswing(t);
  const deviation = (t: number): number => {
    if (t < takeAway) return 0;
    if (t < top) return radialEnd * takingAway(t);
    if (t < contact) return radialEnd + (deviated - radialEnd) * downswing(t);
    return deviated;
  };
  // The arm and the mallet as one about the shoulder where the lean has carried it, the mallet at the angle the deviation leaves to the arm (`HumanPoloHand.preparePlace`).
  const plane: IHumanPoloHandPlane = { u, w, normal };
  const place = prepareHumanPoloHandPlace(hand, plane);
  const station = (t: number): IHumanPoloHandStation =>
    place(shoulderAt(rolled(t)), d, armAt(t), deviation(t));

  // The swing's head must stay clear of the horse: outside the straddle's half width wherever it is below the seat.
  const feet: number[] = [local.limbs.leftLeg?.point, local.limbs.rightLeg?.point]
    .filter((p): p is IAutoMovieVector3 => p !== undefined)
    .map((p: IAutoMovieVector3): number => Math.abs(p.x));
  const flank: number =
    feet.length === 0 ? m.hipHalfWidth : Math.max(...feet) - m.shankRadius;
  for (let k: number = 0; k <= 16; ++k) {
    const t: number = top + ((finish - top) * k) / 16;
    const p: IAutoMovieVector3 = station(t).head;
    if (Math.abs(p.x) < flank && p.y < 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "side",
        value: params.side,
        feasible: null,
        reason: `the mallet's head would pass through the horse ${t.toFixed(2)} s into the stroke`,
        fix: "strike a ball further out from the horse",
      });
  }

  const into = (t: number): number => leaningIn(t) * (1 - settling(t));
  const held = prepareStrikingHeldGoal(context, tool, 0);
  const grip: IAutoMovieVector3 = HumanHand.prepareOffset(
    context.body,
    "right",
    "grip",
  )().point;
  // The elbow hung from the body, as the sword strokes leave it (`StrikingBlade`).
  const hang: ReturnType<typeof AutoMovieMotionHumanBend.prepareHang> =
    AutoMovieMotionHumanBend.prepareHang(context.body, "right");

  // The ball leaves along the head's travel at the contact.
  const travel: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    atContact.rotation,
    w,
  );
  const grips: IAutoMovieMotionHumanContactWindow[] = readStrikingHeldGrips(tool);
  // The second the lean begins, and the window the head is held to the ball.
  const leanStart: number = takeAway - HUMAN_POLO_FORM_PHASES.lean;
  const hitStart: number = contact - HUMAN_POLO_FORM_HIT;
  const hitEnd: number = contact + HUMAN_POLO_FORM_HIT;
  const goals: IAutoMovieMotionHumanActionPlan = {
    end,
    events: timetable.events,

    contacts: [
      ...grips,
      ...(["left", "right"] as const)
        .filter((s) => context.entry.feet[s].planted)
        .map(
          (s): IAutoMovieMotionHumanContactWindow => ({
            part: `${s}Foot`,
            kind: "plant",
            start: 0,
            end: 1,
            support: { kind: "prop", subject: params.on },
          }),
        ),
    ],
    base: entered,
    holds: readStrikingHeldProps(context, tool),
    launches: [
      {
        prop: params.ball,
        time: struck,
        point: ballWorld,
        velocity: AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.normalize({ ...travel, y: 0 }),
          speed,
        ),
      },
    ],
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      const clamped: number = Math.max(0, Math.min(end, t));
      const now: IAutoMovieRigidTransform = carrier(context.offset + clamped);
      // Before the lean begins the arm is the entry's; from it on the plan writes the swing's goal to the end, so the trajectory reads it everywhere it lays the arm.
      if (clamped < leanStart)
        return humanMountedFrameMove(local, HUMAN_MOUNTED_FRAME_LOCAL, now);
      const shown: IAutoMovieMotionHumanPosture = prepareMixHumanPosture(
        local,
        posed(rolled(clamped)),
      )(into(clamped));
      const at: IHumanPoloHandStation = station(clamped);
      // The head held to the ball only at the contact.
      const bend: IAutoMovieVector3 = hang(shown);
      const goal: IAutoMovieHumanLimbGoal =
        hitStart <= clamped && clamped < hitEnd
          ? held(
              {
                point: AutoMovieEngineVector3.add(
                  at.wrist,
                  AutoMovieEngineQuaternion.rotateVector(at.rotation, grip),
                ),
                rotation: at.rotation,
              },
              bend,
            )
          : { point: at.wrist, rotation: at.rotation, bend, elbow: "strain" };
      return humanMountedFrameMove(
        { ...shown, limbs: { ...shown.limbs, rightArm: goal } },
        HUMAN_MOUNTED_FRAME_LOCAL,
        now,
      );
    },
  };
  // The swinging arm is laid as a planned trajectory: the reach into the carry over the lean, the swing held from the take-away to the finish at the wrist's own peak speed, the return in the settle.
  const span: IAutoMovieMotionHumanArmPlanned.ISpan = {
    start: Math.max(0, takeAway - HUMAN_POLO_FORM_PHASES.lean),
    ready: takeAway,
    relax: finish,
    end,
  };
  let peak: number = 0;
  for (let k: number = 1; k <= 64; ++k) {
    const a: number = takeAway + ((finish - takeAway) * (k - 1)) / 64;
    const b: number = takeAway + ((finish - takeAway) * k) / 64;
    peak = Math.max(
      peak,
      AutoMovieEngineVector3.distance(station(b).wrist, station(a).wrist) /
        (b - a),
    );
  }
  return humanMountedFrameTraced(
    goals,
    carrier,
    context.offset,
    (laid: IAutoMovieMotionHumanActionPlan) =>
      trajectoryArmGoal({
        context,
        plan: laid,
        side: "right",
        span,
        pace: (): number => peak,
      }),
  );
}
