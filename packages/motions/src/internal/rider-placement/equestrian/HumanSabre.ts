import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbReference,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSabre,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieMotionHumanSword,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../../authoring/AutoMovieMotionHumanBend";
import { trajectoryArmGoal } from "../../arm-placement/trajectoryArmGoal";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_BONES_RIGHT_SHOULDER } from "../../body-kinematics/HUMAN_BONES_RIGHT_SHOULDER";
import { humanFrameForward } from "../../floor-support/crawl/humanFrameForward";
import { prepareHumanFramePoint } from "../../reference-frames/prepareHumanFramePoint";
import { prepareHumanLimbReference } from "../../mobility-aids/crutches/prepareHumanLimbReference";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { prepareStrikingHeldGoal } from "../../striking-held/prepareStrikingHeldGoal";
import { prepareStrikingHeldHand } from "../../striking-held/prepareStrikingHeldHand";
import { prepareTurnedStrikingBlade } from "../../striking-blade/prepareTurnedStrikingBlade";
import { readStrikingHeldGrips } from "../../striking-held/readStrikingHeldGrips";
import { readStrikingHeldProps } from "../../striking-held/readStrikingHeldProps";
import { readStrikingHeldTool } from "../../striking-held/readStrikingHeldTool";
import {
  HumanMountedFrame,
  type IHumanMountedFrameReader,
  humanMountedFrameMove,
  HUMAN_MOUNTED_FRAME_LOCAL,
  prepareHumanMountedFrameContact,
  humanMountedFrameTraced,
} from "./HumanMountedFrame";
import {
  type IHumanMountedPresentationStation,
  humanMountedPresentationStation,
} from "./HumanMountedPresentation";
import {
  HUMAN_SABRE_FORM_FAR,
  HUMAN_SABRE_FORM_REACHED,
  HUMAN_SABRE_FORM_SKIN,
  HUMAN_SABRE_FORM_REACH,
} from "./HumanSabreForm";
import { HUMAN_SWORD_GUARD_GUARDS } from "../../staged-motion/partner-sequences/HumanSwordGuard";
import { prepareHumanUnseatPoseReach } from "./HumanUnseatPose";
import { humanSabreCharge, humanSabreChargeEvents } from "./humanSabreCharge";
import { latency as humanResponseLatency } from "../../seeded-variation/human-response/latency";
import { prepareOffset as humanHandPrepareOffset } from "../../hand-placement/human-hand/prepareOffset";

/**
 * A sabre's slope and engage from the saddle (`IAutoMovieMotionHumanSabre`):
 * carried on the seat contact, the right hand closes on the held sabre's grip
 * and is placed by the sabre's own geometry (`StrikingHeld`) at stations laid
 * from the right shoulder joint. At the slope the upper arm hangs and the
 * forearm lies level forward, the hand in front of the elbow holding the blade
 * upright with the edge forward, and the grip is loosened: the blade turns in
 * the hand about the grip (the grip window's in-hand motion) until its back
 * rests on the front of the right shoulder, point up and a little back, edge
 * forward, as the historical slope carries it with the hilt pivoting between
 * the thumb and the fingers; at the charge the fingers close back to the full
 * grip and the hand comes to the engage, the ox's raised hilt about the
 * shoulder turned toward the line with the point leading along it. The left
 * hand holds both reins at their middle. A charge cue brings the slope to the
 * engage after the rider's warned reaction over `transition` seconds by a
 * minimum-jerk path in the seat frame; the grip stays closed throughout.
 * Register `HumanSabre` to use it.
 */
export const HumanSabre: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanSabre> =
  {
    name: "sabre",
    interrupts: {
      any: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
    },
    plan: planHumanSabre,
  };

/**
 * The law's context.
 */
type Context = IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSabre>;

/**
 * A carriage's station in the seat frame: the grip's place, the way the blade
 * points and the way its true edge faces.
 */
interface IStation {
  /**
   * The grip's place, metres.
   */
  grip: IAutoMovieVector3;

  /**
   * The way the blade points, a unit vector.
   */
  axis: IAutoMovieVector3;

  /**
   * The way the true edge faces.
   */
  edge: IAutoMovieVector3;
}

/**
 * The alternatives of `StationsEntryItem`'s site.
 */
type StationsEntryItem = "slope" | "engage";

/**
 * Admit the carriage and the charge, lay both stations, then sample.
 */
function planHumanSabre(context: Context): IAutoMovieMotionHumanActionPlan {
  const params: IAutoMovieMotionHumanSabre = context.params;
  const entered: IAutoMovieMotionHumanBase = context.entry.base;
  if (entered.kind !== "seated")
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "base",
      value: entered.kind,
      feasible: { kind: "alternatives", values: ["ride", "mounted"] },
      reason: `a sabre is carried from the saddle, and the performer is ${entered.kind}`,
      fix: "ride the horse first",
    });
  humanSabreCharge(params);
  const support = context.prop(params.on);
  const carrier: IHumanMountedFrameReader = HumanMountedFrame(
    support,
    params.on,
    params.frame ?? "seat",
  );
  const origin: IAutoMovieRigidTransform = carrier(context.offset);
  const local: IAutoMovieMotionHumanPosture = humanMountedFrameMove(
    context.entry.posture,
    origin,
    HUMAN_MOUNTED_FRAME_LOCAL,
  );
  const tool: IAutoMovieMotionHumanStrikingHeld.ITool = readStrikingHeldTool(
    context,
    "right",
    params.prop,
    { tip: "point", edge: "edge" },
  );
  const goal = prepareStrikingHeldGoal(context, tool, tool.length);
  const m = context.body.measure;
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  // The elbow hung from the body, as the sword strokes leave it (`StrikingBlade`).
  const hang: ReturnType<typeof AutoMovieMotionHumanBend.prepareHang> =
    AutoMovieMotionHumanBend.prepareHang(context.body, "right");

  // The stations in the seat frame, laid from the right shoulder joint where the seated trunk places it.
  const shoulder: IAutoMovieVector3 = preparePoseBones(
    context.body,
    HUMAN_BONES_RIGHT_SHOULDER,
  )(
    prepareResolveHumanPosture(
      context.body,
      HUMAN_BONES_RIGHT_SHOULDER,
    )({ ...local, limbs: {} }).pose,
  )[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
  const arm: number = m.upperArm + m.forearm;
  function row(
    parts: IAutoMovieMotionHumanSword.IParts,
    yaw: number,
  ): IAutoMovieVector3 {
    return prepareHumanFramePoint({ origin: { x: 0, y: 0, z: 0 }, yaw })({
      x: -parts.out,
      y: parts.up,
      z: parts.forward,
    });
  }
  // The charge: after the warned reaction, while galloping.
  let from: number | undefined;
  if (params.cue !== undefined) {
    // The earliest cue instant inside the act, read once where the cue track enters.
    let charge: number | undefined;
    for (const c of context.cue(params.cue)) {
      const time: number = c.time - context.offset;
      if (time >= 0 && time <= params.duration && (charge === undefined || time < charge))
        charge = time;
    }
    if (charge === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "cue",
        value: params.cue,
        feasible: null,
        reason: `the cue track ${params.cue} has no instant inside the act`,
        fix: "cue the charge inside the act",
      });
    const film: number = context.offset + charge;
    // The horse's gait at the charge: the latest change on the ride's own gait track at or before it.
    let latest: { time: number; name: string } | undefined;
    for (const c of params.gaits === undefined ? [] : context.cue(params.gaits))
      if (c.time <= film && (latest === undefined || c.time >= latest.time))
        latest = c;
    const gait: string | undefined = latest?.name.split("-").at(-1);
    if (gait !== "gallop")
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "cue",
        value: film,
        feasible: null,
        reason: `the charge is cued at film second ${film.toFixed(3)} while the horse ${gait === undefined ? "shows no gait change on its track" : `goes at the ${gait}`}, before its gallop`,
        fix: "cue the charge on the gallop leg, and name the ride's gait track in gaits",
      });
    from =
      charge +
      humanResponseLatency(
        context.skill,
        context.random("sabre"),
        "reaction",
        true,
        context.attributes,
      );
  }
  const ratio = (t: number): number =>
    params.carry === "engage"
      ? 1
      : from === undefined
        ? 0
        : share(Math.min(1, Math.max(0, (t - from) / params.transition)));
  // The engage: a station toward the target when one is named, read where it is as the engage completes and moved into the seat frame; straight ahead along the seat's forward otherwise.
  const engagedAt: number = context.offset + (from ?? 0) + params.transition;
  const aimed: IAutoMovieRigidTransform = carrier(engagedAt);
  const ahead: IAutoMovieVector3 =
    params.target === undefined
      ? AutoMovieEngineVector3.add(shoulder, {
          x: 0,
          y: 0,
          z: HUMAN_SABRE_FORM_FAR,
        })
      : AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.inverse(aimed.rotation),
          AutoMovieEngineVector3.subtract(
            context.prepareAim(params.target)(engagedAt).point,
            aimed.position,
          ),
        );
  const engaged: IHumanMountedPresentationStation =
    humanMountedPresentationStation(
      m,
      local.root,
      "right",
      ahead,
      HUMAN_SABRE_FORM_REACHED * (m.upperArm + m.forearm + 0.5 * m.hand),
      "target",
    );
  // The engage: the ox's raised hilt (`HumanSwordGuard.GUARDS.ox`) about the shoulder turned toward the line, the point leading along it.
  const ox = HUMAN_SWORD_GUARD_GUARDS.ox;
  const line: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    ahead,
    engaged.shoulder,
  );
  const bearing: number = (Math.atan2(line.x, line.z) * 180) / Math.PI;
  const engageGrip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    engaged.shoulder,
    AutoMovieEngineVector3.scale(row(ox.hilt, bearing), arm),
  );
  const stations: Readonly<Record<StationsEntryItem, IStation>> = {
    // The upper arm hanging and the forearm level forward, the grip in front of the elbow, the blade upright and the edge forward: the carry, which the hand's grip holds at its own angle to the forearm.
    slope: {
      grip: prepareHumanFramePoint({ origin: shoulder, yaw: local.yaw })({
        x: 0,
        y: -m.upperArm,
        z: m.forearm + 0.5 * m.hand,
      }),
      axis: { x: 0, y: 1, z: 0 },
      edge: humanFrameForward(local.yaw),
    },
    engage: {
      grip: engageGrip,
      axis: AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(ahead, engageGrip),
      ),
      edge: row(ox.edge, bearing),
    },
  };
  // Each station's grip within the arm's reach of its shoulder, read in closed form before the trajectory is laid.
  const most: number = m.upperArm + m.forearm + 0.5 * m.hand;
  AutoMovieMotionHumanRefusal.Bound.within(
    "carry",
    AutoMovieEngineVector3.distance(stations.slope.grip, shoulder),
    0,
    most,
  );
  AutoMovieMotionHumanRefusal.Bound.within(
    "target",
    AutoMovieEngineVector3.distance(stations.engage.grip, engaged.shoulder),
    0,
    most,
  );
  const duration: number = params.duration;
  // The slope: the historical slope rests the back of the blade on the right shoulder with the grip loosened, the hilt pivoting in the palm between the thumb and the fingers. The hand holds the carry, and the blade turns in the hand about the grip until its back lies along the front of the shoulder; it turns back as the fingers close to the full grip over the first half of the charge's transition, before the engage.
  const rested: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(
      AutoMovieEngineVector3.add(shoulder, {
        x: 0,
        y: 0,
        z: HUMAN_SABRE_FORM_SKIN,
      }),
      stations.slope.grip,
    ),
  );
  const carried: IAutoMovieMotionHumanStrikingHeld.IHandFrame =
    prepareStrikingHeldHand(
      tool,
      tool.length,
      stations.slope.axis,
      stations.slope.edge,
    )(stations.slope.grip);
  const pivoted: number =
    (Math.acos(
      Math.max(
        -1,
        Math.min(1, AutoMovieEngineVector3.dot(stations.slope.axis, rested)),
      ),
    ) *
      180) /
    Math.PI;
  // The world turn about the grip, taken into the hand's own frame, where the grip's in-hand motion is given.
  const loosened: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.inverse(carried.rotation),
    AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.prepareAxisAngle(
        AutoMovieEngineVector3.cross(stations.slope.axis, rested),
      )(pivoted),
      carried.rotation,
    ),
  );
  const socket: IAutoMovieVector3 = humanHandPrepareOffset(
    context.body,
    "right",
    "grip",
  )().point;
  const reached: number = Math.min(HUMAN_SABRE_FORM_REACH, duration);
  const loose = (t: number): number =>
    share(Math.min(1, t / reached)) *
    (from === undefined
      ? 1
      : 1 -
        share(Math.min(1, Math.max(0, (t - from) / (params.transition / 2)))));
  const loosening: (ratio: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareSlerp(
      AutoMovieEngineQuaternion.identity(),
      loosened,
    );
  const inHand = (ratio: number): IAutoMovieRigidTransform => {
    const rotation: IAutoMovieQuaternion = loosening(loose(ratio * duration));
    return {
      rotation,
      position: AutoMovieEngineVector3.subtract(
        socket,
        AutoMovieEngineQuaternion.rotateVector(rotation, socket),
      ),
    };
  };

  // The arm's own solution at the decisive station, the engage when a charge comes and the slope otherwise: the reference every goal keeps from the arrival on, as the sword strokes keep theirs (`StrikingBlade`).
  const anchored: IAutoMovieHumanLimbReference =
    ((): IAutoMovieHumanLimbReference => {
      const at: IStation =
        from === undefined ? stations.slope : stations.engage;
      const stood: IAutoMovieMotionHumanPosture = prepareTurnedStrikingBlade(
        from === undefined ? 0 : engaged.turn,
      )(local);
      return prepareHumanLimbReference("rightArm")(
        prepareResolveHumanPosture(context.body)({
          ...stood,
          limbs: {
            ...stood.limbs,
            rightArm: {
              ...goal(
                prepareStrikingHeldHand(
                  tool,
                  tool.length,
                  at.axis,
                  at.edge,
                )(at.grip),
                { x: 0, y: 0, z: 0 },
              ),
              bend: hang(stood),
            },
          },
        }).pose,
      );
    })();
  const windows: IAutoMovieMotionHumanContactWindow[] = [
    ...readStrikingHeldGrips(tool).map(
      (
        window: IAutoMovieMotionHumanContactWindow,
      ): IAutoMovieMotionHumanContactWindow => ({ ...window, inHand }),
    ),
    {
      part: "leftHand",
      kind: "grip",
      start: 0,
      end: 1,
      support: { kind: "prop", subject: params.on },
    },
  ];
  const leftRein = prepareHumanMountedFrameContact(support, "leftRein");
  const rightRein = prepareHumanMountedFrameContact(support, "rightRein");
  const reachLeft = prepareHumanUnseatPoseReach("left");
  // The carriage between its two stations, by the engage's ratio.
  const gripBetween: (ratio: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(
      stations.slope.grip,
      stations.engage.grip,
    );
  const axisBetween: (ratio: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(
      stations.slope.axis,
      stations.engage.axis,
    );
  const edgeBetween: (ratio: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(
      stations.slope.edge,
      stations.engage.edge,
    );
  // The trunk turns toward a target off the heading by the engage's share.
  const turnedBy: ReturnType<typeof prepareTurnedStrikingBlade> =
    prepareTurnedStrikingBlade(engaged.turn);
  const goals: IAutoMovieMotionHumanActionPlan = {
    end: duration,
    events: humanSabreChargeEvents(params, from),

    contacts: windows,
    base: entered,
    holds: readStrikingHeldProps(context, tool),
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      const clamped: number = Math.max(0, Math.min(duration, t));
      const film: number = context.offset + clamped;
      const s: number = ratio(clamped);
      const grip: IAutoMovieVector3 = gripBetween(s);
      const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        axisBetween(s),
      );
      const edge: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        edgeBetween(s),
      );
      // The stations are laid in the seat frame and carried into the world before the hand is placed, so the goal is the world's own.
      const now: IAutoMovieRigidTransform = carrier(film);
      const toWorld = (p: IAutoMovieVector3): IAutoMovieVector3 =>
        AutoMovieEngineVector3.add(
          now.position,
          AutoMovieEngineQuaternion.rotateVector(now.rotation, p),
        );
      const turn = (v: IAutoMovieVector3): IAutoMovieVector3 =>
        AutoMovieEngineQuaternion.rotateVector(now.rotation, v);
      const shown: IAutoMovieMotionHumanPosture = humanMountedFrameMove(
        turnedBy(local, s),
        HUMAN_MOUNTED_FRAME_LOCAL,
        now,
      );
      const frame = prepareStrikingHeldHand(
        tool,
        tool.length,
        turn(axis),
        turn(edge),
      )(toWorld(grip));
      // The goal as the sword strokes give it (`StrikingBlade`): the elbow hung from the body, kept on the arm's own solution at the decisive station from the arrival on.
      const carried: IAutoMovieRigidTransform = support.frame(film);
      shown.limbs = {
        ...shown.limbs,
        rightArm: {
          ...goal(frame, { x: 0, y: 0, z: 0 }),
          clearExternal: (support.prop.shapes ?? []).map(
            (
              shape: IAutoMovieMotionHumanColliders.IExternal["shapes"][number],
            ): IAutoMovieMotionHumanColliders.IExternal => ({
              subject: params.on,
              part: shape.id,
              pose: carried,
              shapes: [shape],
            }),
          ),
          bend: hang(shown),
          reference: {
            ...anchored,
            weight: Math.min(
              1,
              clamped / Math.min(HUMAN_SABRE_FORM_REACH, duration),
            ),
          },
        },
      };
      // The bridle hand: both reins at their middle.
      const reins: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
        leftRein(film),
        rightRein(film),
      )(0.5);
      return reachLeft(shown, reins, 1);
    },
  };

  // Both arms are laid as planned trajectories on these goals, the reach to the bridle and the sabre's carriage over the first `REACH` seconds and the hold after, so no instant refits them afresh.
  const span: IAutoMovieMotionHumanArmPlanned.ISpan = {
    start: 0,
    ready: Math.min(HUMAN_SABRE_FORM_REACH, duration),
    relax: duration,
    end: duration,
  };
  return humanMountedFrameTraced(
    goals,
    carrier,
    context.offset,
    (local: IAutoMovieMotionHumanActionPlan) =>
      trajectoryArmGoal({
        context,
        plan: local,
        side: "right",
        span,
        with: [
          {
            side: "left",
            span,
          },
        ],
      }),
  );
}
