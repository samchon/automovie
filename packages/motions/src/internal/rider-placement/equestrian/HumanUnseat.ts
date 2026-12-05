import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanUnseat,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanArmAnglesAngles } from "../../arm-placement/prepareHumanArmAnglesAngles";
import { prepareHumanArmReachAttitude } from "../../arm-joint-range/prepareHumanArmReachAttitude";
import { trajectoryArmGoal } from "../../arm-placement/trajectoryArmGoal";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import type {
  IKnockdownFloorFold,
} from "../../human-reaction/fall/knockdown-floor/IKnockdownFloorFold";
import {
  prepareKnockdownFloorFold,
} from "../../human-reaction/fall/knockdown-floor/prepareKnockdownFloorFold";
import {
  prepareKnockdownFloorMeasure,
} from "../../human-reaction/fall/knockdown-floor/prepareKnockdownFloorMeasure";
import { fitKnockdownFloor } from "../../human-reaction/fall/knockdown-floor/fitKnockdownFloor";
import {
  HumanMountedFrame,
  type IHumanMountedFrameReader,
  humanMountedFrameMove,
  prepareHumanMountedFrameContact,
} from "./HumanMountedFrame";
import { HUMAN_UNSEAT_DATA_STEP, HUMAN_UNSEAT_DATA_PUSHES } from "./HumanUnseatData";
import { humanUnseatDragDrag } from "./HumanUnseatDrag";
import {
  HumanUnseatFlight,
  type IHumanUnseatFlightFlight,
  prepareHumanUnseatFlightAt,
} from "./HumanUnseatFlight";
import {
  HUMAN_UNSEAT_POSE_SLUMP,
  humanUnseatPoseSlumped,
  prepareHumanUnseatPoseReach,
  humanUnseatPoseStandingHeight,
  humanUnseatPoseClearsFlank,
  prepareHumanUnseatPoseFlying,
  HUMAN_UNSEAT_POSE_STAND,
  prepareHumanUnseatPoseBeside,
  humanUnseatPoseReachable,
} from "./HumanUnseatPose";
import { prepareOffset as humanHandPrepareOffset } from "../../hand-placement/human-hand/prepareOffset";
import { prepareRotation } from "../../hand-placement/human-hand/prepareRotation";

/**
 * A rider leaving a moving saddle (`IAutoMovieMotionHumanUnseat`): carried on
 * the saddle until the release, then flying from the saddle's own velocity with
 * the fall's push built over `HumanUnseatFlight.TAKE` (no jump in velocity),
 * turning onto the back as the knockdown's fitted lie (`KnockdownFloor`) with
 * the head along the fall and the falling side's hand reaching the floor first,
 * and sliding to a stop; or dragged on the floor behind a foot held in its
 * stirrup until a breakaway stirrup frees it; or stepping clear onto the feet;
 * or slumping over the neck, held by the saddle and a hand in the mane, or
 * sliding off. Register `HumanUnseat` to use it.
 */
export const HumanUnseat: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanUnseat> =
  {
    name: "unseat",
    interrupts: {},
    plan: planHumanUnseat,
  };

/**
 * Admit the fall, find the release, solve the flight or the drag once, then
 * sample.
 */
function planHumanUnseat(context: Context): IAutoMovieMotionHumanActionPlan {
  const params: IAutoMovieMotionHumanUnseat = context.params;
  const entered: IAutoMovieMotionHumanBase = context.entry.base;
  if (entered.kind !== "seated")
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "base",
      value: entered.kind,
      feasible: { kind: "alternatives", values: ["sit", "ride", "mounted"] },
      reason: `a rider leaves a saddle they sit in, and the performer is ${entered.kind}`,
      fix: "sit on the carrier first",
    });
  AutoMovieMotionHumanRefusal.Bound.least(
    "release",
    params.release ?? 0,
    0,
    "s",
  );
  AutoMovieMotionHumanRefusal.Bound.least("lie", params.lie ?? 1, 0, "s");
  if (params.push !== undefined)
    AutoMovieMotionHumanRefusal.Bound.above("push", params.push, 0, "m/s");
  if (params.free !== undefined) AutoMovieMotionHumanRefusal.Bound.above("free", params.free, 0, "s");
  if (params.fall === "drag" && params.stirrup === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "stirrup",
      value: undefined,
      feasible: null,
      reason: "a drag holds the foot in a stirrup, and none is named",
      fix: "name the stirrup contact the foot stays in",
    });

  const support: IAutoMovieMotionHumanPropReader = context.prop(params.on);
  const carrier: IHumanMountedFrameReader = HumanMountedFrame(
    support,
    params.on,
    params.frame,
  );
  const origin: IAutoMovieRigidTransform = carrier(context.offset);
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const carried = (t: number): IAutoMovieMotionHumanPosture =>
    humanMountedFrameMove(entry, origin, carrier(context.offset + t));
  const side: AutoMovieHumanSide = params.side ?? "left";
  const lie: number = params.lie ?? 1;

  // The release: the cue's first instant inside the act, as a hit, or the authored second.
  let release: number = params.release ?? 0;
  if (params.cue !== undefined) {
    // The earliest cue instant inside the act, read once where the cue track enters.
    let hit: number | undefined;
    for (const c of context.cue(params.cue)) {
      const time: number = c.time - context.offset;
      if (time >= 0 && (hit === undefined || time < hit)) hit = time;
    }
    if (hit === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "cue",
        value: params.cue,
        feasible: null,
        reason: `the cue track ${params.cue} has no instant inside the act`,
        fix: "cue the hit after the act begins",
      });
    release = hit;
  }
  const slumping: boolean = params.fall === "slump";
  const leave: number = release + (slumping ? HUMAN_UNSEAT_POSE_SLUMP : 0);
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const slumpAt = (t: number): number =>
    slumping
      ? share(Math.min(1, Math.max(0, (t - release) / HUMAN_UNSEAT_POSE_SLUMP)))
      : 0;
  const seatedAt = (t: number): IAutoMovieMotionHumanPosture =>
    humanUnseatPoseSlumped(carried(t), slumpAt(t));

  // A slumped rider who stays on is carried to the end, the hand in the mane.
  if (slumping && params.stays !== false) {
    const end: number = leave + lie;
    const mane: ((film: number) => IAutoMovieVector3) | undefined =
      params.mane === undefined
        ? undefined
        : prepareHumanMountedFrameContact(support, params.mane);
    const reachMane = prepareHumanUnseatPoseReach(other(side));
    return {
      end,
      events: [{ name: "slump", time: release }],
      contacts: [
        window("seat", "seat", 0, 1, params.on),
        ...(params.mane === undefined
          ? []
          : [
              window(
                `${other(side)}Hand`,
                "grip",
                leave / end,
                1,
                params.on,
              ),
            ]),
      ],
      base: entered,
      posture: (t: number): IAutoMovieMotionHumanPosture => {
        const clamped: number = Math.max(0, Math.min(end, t));
        const shown: IAutoMovieMotionHumanPosture = seatedAt(clamped);
        const point: IAutoMovieVector3 | undefined = mane?.(
          context.offset + clamped,
        );
        return point === undefined
          ? shown
          : reachMane(shown, point, slumpAt(clamped));
      },
    };
  }

  // The release state: the carried root's own velocity, and the fall's push turned with the carrier.
  const at: IAutoMovieMotionHumanPosture = seatedAt(leave);
  const velocity: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.subtract(
      seatedAt(leave + HUMAN_UNSEAT_DATA_STEP).root,
      seatedAt(Math.max(0, leave - HUMAN_UNSEAT_DATA_STEP)).root,
    ),
    1 /
      (leave +
        HUMAN_UNSEAT_DATA_STEP -
        Math.max(0, leave - HUMAN_UNSEAT_DATA_STEP)),
  );
  const turn: IAutoMovieRigidTransform = carrier(context.offset + leave);
  const sign: number = side === "left" ? 1 : -1;
  const pushes = HUMAN_UNSEAT_DATA_PUSHES[params.fall];
  const push: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineQuaternion.rotateVector(
      turn.rotation,
      AutoMovieEngineVector3.normalize({
        ...pushes.direction,
        x: sign * pushes.direction.x,
      }),
    ),
    params.push ?? pushes.speed,
  );

  // The lie it lands into and the height its root lies or stands at.
  const lying: IKnockdownFloorFold = prepareKnockdownFloorFold(
    fitKnockdownFloor(context.body, 1),
  )(1, 1);
  const standing: boolean = params.fall === "clear";
  const floor: number = standing
    ? humanUnseatPoseStandingHeight(context.body)
    : prepareKnockdownFloorMeasure(context.body)(lying).floor;

  if (params.fall === "drag")
    return humanUnseatDragDrag({
      context,
      support,
      carrier,
      seatedAt,
      release: leave,
      stirrup: params.stirrup!,
      side,
      free: params.free,
      lie,
      lying,
      floor,
      window,
    });

  const flight: IHumanUnseatFlightFlight = HumanUnseatFlight(
    at.root,
    velocity,
    push,
    floor,
  );
  if (
    push.x * sign !== 0 &&
    params.fall !== "back" &&
    params.fall !== "forward"
  )
    humanUnseatPoseClearsFlank(
      context.body,
      entry,
      origin,
      carrier,
      context.offset + leave,
      flight,
    );
  const travel: IAutoMovieVector3 = {
    ...AutoMovieEngineVector3.subtract(flight.landed, at.root),
    y: 0,
  };
  const facing: number = standing
    ? at.yaw
    : (Math.atan2(-travel.x, -travel.z) * 180) / Math.PI;
  const land: number = leave + flight.land;
  const end: number = land + Math.max(lie, flight.stop);
  // The flying body, without the reaching hand, at a local second.
  const flying = prepareHumanUnseatPoseFlying(
    context.body,
    at,
    standing ? HUMAN_UNSEAT_POSE_STAND : lying,
    facing,
  );
  const flightAt = prepareHumanUnseatFlightAt(flight);
  const flown = (t: number): IAutoMovieMotionHumanPosture => {
    const u: number = Math.max(0, t - leave);
    return flying(
      flightAt(u),
      share(flight.land === 0 ? 1 : Math.min(1, u / flight.land)),
    );
  };
  const besideOf = prepareHumanUnseatPoseBeside(side, context.body);
  const reachSide = prepareHumanUnseatPoseReach(side);
  // The falling hand meets the floor beside the hip at the first instant of the flight that brings it within the arm's reach, at the latest at the landing.
  const reached: number | undefined = standing
    ? land
    : humanUnseatPoseReachable(
        context.body,
        side,
        leave,
        land,
        flown,
        (t: number) => besideOf(flown(t)),
      );
  if (reached === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "fall",
      value: context.offset + land,
      feasible: null,
      reason: `the falling ${side} hand cannot reach the floor beside the hip before the landing at film second ${(context.offset + land).toFixed(3)}`,
      fix: "fall from lower, or to the other side",
    });
  const touch: number = reached;
  const hand: string = `${side}Hand`;
  const before: number = leave / end;

  // The flying body with the falling hand sent to its place beside the
  // shoulder, at a local second after the release.
  const reaching = (t: number): IAutoMovieMotionHumanPosture => {
    const shown: IAutoMovieMotionHumanPosture = flown(t);
    return reachSide(shown, besideOf(shown), 1);
  };
  // The palm bears on the floor at the hand's place, palm down. The goal's
  // point is the wrist's, so it stands the palm's offset off that place,
  // turned with the hand: the palm, not the wrist, is on the floor.
  const palm: IAutoMovieVector3 = humanHandPrepareOffset(
    context.body,
    side,
    "palm",
  )().point;
  const palmTurn: ReturnType<typeof prepareRotation> =
    prepareRotation(side);
  const armOf = (
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieHumanLimbGoal =>
    (side === "left" ? posture.limbs.leftArm : posture.limbs.rightArm)!;
  const onFloor = (
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieVector3 => ({
    ...armOf(posture).point,
    y: 0,
  });
  const palmDown = (
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieQuaternion =>
    palmTurn({
      fingers: AutoMovieEngineQuaternion.rotateVector(
        humanPostureHeading({ yaw: posture.yaw, pitch: 0, roll: 0 }),
        { x: side === "left" ? 1 : -1, y: 0, z: 0 },
      ),
      palm: { x: 0, y: -1, z: 0 },
    });
  // A palm flat on the floor bears alike at any heading about the vertical,
  // so the hand asks palm down with the fingers out to the side, turned about
  // the vertical to the nearest heading the arm meets on the lie it holds it
  // through (`AutoMovieMotionHumanArmReach`), chosen once at the landing: the
  // fingers-out heading asks the lying arm's forearm past its twist, and the
  // hand that misses it pitches its fingers through the floor.
  const heading: number = standing
    ? 0
    : ((): number => {
        const lain: IAutoMovieMotionHumanPosture = reaching(land);
        return prepareHumanArmReachAttitude({
          body: context.body,
          side,
          name: "fall",
        })({
          posture: lain,
          bend: armOf(lain).bend,
          requested: palmDown(lain),
          axis: { x: 0, y: 1, z: 0 },
          wrist: (rotation: IAutoMovieQuaternion): IAutoMovieVector3 =>
            AutoMovieEngineVector3.subtract(
              onFloor(lain),
              AutoMovieEngineQuaternion.rotateVector(rotation, palm),
            ),
        }).turn;
      })();
  // The turn about the vertical the palm's heading takes, fixed at the landing.
  const headed: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(
    { x: 0, y: 1, z: 0 },
  )(heading);
  const goals: IAutoMovieMotionHumanActionPlan = {
    end,
    events: [
      { name: "release", time: leave },
      ...(standing ? [] : [{ name: "touch", time: touch }]),
      { name: "land", time: land },
    ],
    contacts: [
      window("seat", "seat", 0, before, params.on),
      ...(context.entry.feet.left.planted
        ? [window("leftFoot", "plant", 0, before, params.on)]
        : []),
      ...(context.entry.feet.right.planted
        ? [window("rightFoot", "plant", 0, before, params.on)]
        : []),
      ...(standing
        ? (["leftFoot", "rightFoot"] as const).map((part) =>
            window(part, "plant", land / end, 1),
          )
        : [
            window(hand, "plant", touch / end, 1),
            window("back", "lie", land / end, 1),
          ]),
    ],
    base: { kind: standing ? "standing" : "lying" },
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      const clamped: number = Math.max(0, Math.min(end, t));
      // The release instant is still the seat's: the body leaves it with the
      // seat's own pose (the flight starts from it), and the falling hand's
      // trajectory leaves from the arm shown there, which the trajectory reads off
      // this plan at its span's start.
      if (clamped <= leave) return seatedAt(clamped);
      // After the release the falling hand's goal is its place on the floor beside the shoulder, which the trajectory reaches by the touch.
      if (standing) return flown(clamped);
      const reached: IAutoMovieMotionHumanPosture = reaching(clamped);
      // The palm on the floor at its reachable heading, from the touch on; until then the goal is only where the trajectory is bound.
      const rotation: IAutoMovieQuaternion =
        AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(headed, palmDown(reached)),
        );
      const down: IAutoMovieHumanLimbGoal = {
        ...armOf(reached),
        point: AutoMovieEngineVector3.subtract(
          onFloor(reached),
          AutoMovieEngineQuaternion.rotateVector(rotation, palm),
        ),
        contact: palm,
        rotation,
        planted: clamped >= touch,
      };
      return {
        ...reached,
        limbs:
          side === "left"
            ? { ...reached.limbs, leftArm: down }
            : { ...reached.limbs, rightArm: down },
      };
    },
  };
  if (standing) return goals;
  // The falling body flies free of any carrier, so the hand's way to the floor is laid as one planned trajectory in the world: the reach from the release to the touch, clear of the trunk and the thighs, then the hold on the floor. Before the release the carried seat is shown as the law gives it, the trajectory read only from the release on.
  const traced: IAutoMovieMotionHumanActionPlan = trajectoryArmGoal({
    context,
    plan: goals,
    side,
    // The trajectory leaves from the arm shown at the release: the carried seat's, not the entry's.
    rest: prepareHumanArmAnglesAngles(side)(
      prepareResolveHumanPosture(context.body)(seatedAt(leave)).pose,
    ),
    span: { start: leave, ready: touch, relax: end, end },
  });
  const prepareRelease = (
    before: IAutoMovieMotionHumanActionPlan.Read,
    after: IAutoMovieMotionHumanActionPlan.Read,
  ): IAutoMovieMotionHumanActionPlan.Read =>
    (t, projection, evaluation) => (t < leave ? before : after)(
      t,
      projection,
      evaluation,
    );
  return {
    ...traced,
    posture: prepareRelease(goals.posture, traced.posture),
    preparePosture: (channels) =>
      prepareRelease(
        goals.preparePosture?.(channels) ?? goals.posture,
        traced.preparePosture?.(channels) ?? traced.posture,
      ),
  };
}

/**
 * A contact window over shares of the act, on the carrier or the ground.
 */
function window(
  part: string,
  kind: IAutoMovieMotionHumanContactWindow["kind"],
  from: number,
  to: number,
  on?: string,
): IAutoMovieMotionHumanContactWindow {
  return {
    part: part as IAutoMovieMotionHumanContactWindow["part"],
    kind,
    start: from,
    end: to,
    support:
      on === undefined ? { kind: "ground" } : { kind: "prop", subject: on },
  };
}

/**
 * The other side.
 */
function other(side: AutoMovieHumanSide): AutoMovieHumanSide {
  return side === "left" ? "right" : "left";
}

/**
 * The law's context.
 */
type Context = IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanUnseat>;
