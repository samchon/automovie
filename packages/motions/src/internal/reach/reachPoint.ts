import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3, AutoMovieEngineQuaternion, AutoMovieEngineMath } from "@automovie/engine";
import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanReach, IAutoMovieMotionHumanPreparedPart, AutoMovieHumanSide, IAutoMoviePose, IAutoMovieMotionHumanPosture, AutoMovieHumanoidBone, IAutoMovieResolvedBones, IAutoMovieVector3, IAutoMovieMotionHumanDefault, IAutoMovieResolvedBone, IAutoMovieMotionHumanPreparedTrack } from "@automovie/interface";
import type { IHumanLimbKey } from "../prepared-tracks/IHumanLimbKey";
import { prepareHumanAimTrack } from "../prepared-tracks/prepareHumanAimTrack";
import { prepareHumanJointTrack } from "../prepared-tracks/prepareHumanJointTrack";
import { prepareHumanLimbTrack } from "../prepared-tracks/prepareHumanLimbTrack";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { measureHumanReachMargin as marginReach } from "../reach-placement/measureHumanReachMargin";
import { readHumanDefaultNumber as numeric } from "../reach-placement/readHumanDefaultNumber";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHandShape } from "../hand-kinematics/presets/HumanHandShape";
import { prepareHumanFrameLocal } from "../reference-frames/prepareHumanFrameLocal";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";
import { prepareHumanNaturalBend } from "../body-kinematics/prepareHumanNaturalBend";

import { straight } from "./straight";

/**
 * Point at a target: the arm raised so the index finger's line passes through
 * the target, held, then relaxed.
 */
export function reachPoint<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IPoint<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const time: number = props.phases.time(props.times.point);
  const relax: number | undefined =
    props.times.relax === undefined
      ? undefined
      : props.phases.time(props.times.relax);
  if (relax !== undefined && !(relax > time))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "times",
      value: { point: props.times.point, relax: props.times.relax },
      reason: `the arm relaxes at ${relax} s, not after it points at ${time} s`,
      fix: "name a relax instant after the point instant",
    });
  const side: AutoMovieHumanSide = props.side;
  const left: boolean = side === "left";
  const pose: IAutoMoviePose = context.entry.pose;
  const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
  const hand: AutoMovieHumanoidBone = left ? "leftHand" : "rightHand";
  const finger: AutoMovieHumanoidBone = left
    ? "leftIndexProximal"
    : "rightIndexProximal";
  const bones: IAutoMovieResolvedBones = preparePoseBones(context.body)(pose);
  const shoulder: IAutoMovieVector3 =
    bones[
      left
        ? AutoMovieEngineBoneIndex.leftUpperArm
        : AutoMovieEngineBoneIndex.rightUpperArm
    ]!.worldPosition;
  const target: IAutoMovieVector3 = prepareHumanFrame(
    context,
    props.target,
  )().at(time).position;
  const floor: { origin: IAutoMovieVector3; yaw: number } = {
    origin: posture.root,
    yaw: posture.yaw,
  };
  const local: ReturnType<typeof prepareHumanFrameLocal> =
    prepareHumanFrameLocal(floor);
  if (local(target).z < local(shoulder).z)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "target",
      value: target,
      reason: `the target lies behind the ${side} shoulder's frontal plane, where the arm cannot aim`,
      fix: "turn the body toward the target first",
    });
  const direction: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(target, shoulder),
  );
  const margin: IAutoMovieMotionHumanDefault.IValued =
    AutoMovieMotionHumanDefaults.value(context, { key: "reach.margin" });
  const wrist: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    shoulder,
    AutoMovieEngineVector3.scale(
      direction,
      marginReach(
        { type: "bend", least: numeric(margin) },
        context.body.measure.upperArm,
        context.body.measure.forearm,
      ),
    ),
  );
  const bend: IAutoMovieVector3 | null = prepareHumanNaturalBend(
    context,
    side,
  )(wrist);
  if (bend === null)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "target",
      value: target,
      reason: `the target lies on the line from the head through the ${side} shoulder, where the elbow has no natural pole`,
      fix: "turn the body toward the target first",
    });
  const entry: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[hand]]!;
  const rest: IHumanLimbKey["goal"] = {
    point: entry.worldPosition,
    rotation: entry.worldRotation,
    bend: bones[
      left
        ? AutoMovieEngineBoneIndex.leftLowerArm
        : AutoMovieEngineBoneIndex.rightLowerArm
    ]!.worldPosition,
  };
  const aimed: IHumanLimbKey["goal"] = {
    point: wrist,
    // The hand turned so the index finger's rest line, wrist to knuckle,
    // runs along the line to the target.
    rotation: AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineMath.rotationBetween(
        AutoMovieEngineVector3.subtract(
          bones[AutoMovieEngineBoneIndex[finger]]!.worldPosition,
          entry.worldPosition,
        ),
        direction,
      ),
      entry.worldRotation,
    ),
    bend,
  };
  const lead: number = straight(
    AutoMovieEngineVector3.distance(entry.worldPosition, wrist),
  );
  const rise: number = Math.max(0, time - lead);
  const fall: number | undefined =
    relax === undefined ? undefined : Math.max(time, relax - lead);
  const end: number = relax ?? props.phases.end;
  const keys: IHumanLimbKey[] = [
    ...(rise < time ? [{ time: rise, goal: rest }] : []),
    { time, goal: aimed },
    ...(fall !== undefined && fall > time
      ? [{ time: fall, goal: aimed }]
      : []),
    ...(relax === undefined ? [] : [{ time: relax, goal: rest }]),
  ].map(
    (key: {
      time: number;
      goal: IHumanLimbKey["goal"];
    }): IHumanLimbKey => ({ type: "stop", pose, ...key }),
  );
  // The aim and the finger shape fade in over the rise and out over the
  // fall, each between two stops (a minimum-jerk ramp).
  const weight: AutoMovieEngineMotionKeyCurve.IKey[] = [
    ...(rise < time ? [{ time: rise, value: 0 }] : []),
    { time, value: 1 },
    ...(fall !== undefined && fall > time ? [{ time: fall, value: 1 }] : []),
    ...(relax === undefined ? [] : [{ time: relax, value: 0 }]),
  ].map(
    (key: { time: number; value: number }): AutoMovieEngineMotionKeyCurve.IKey => ({
      type: "stop",
      ...key,
    }),
  );
  const input: string = left ? "reach.point.left" : "reach.point.right";
  const knuckle: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[finger]]!;
  const tracks: IAutoMovieMotionHumanPreparedTrack[] = [
    prepareHumanLimbTrack({
      start: rise,
      end,
      body: context.body,
      limb: left ? "leftArm" : "rightArm",
      keys,
      command: "AutoMovieMotionHumanReach.point",
      ...(context.work === undefined ? {} : { work: context.work }),
    }),
    ...Object.entries(HumanHandShape(side, "point")).map(
      ([bone, angles]): IAutoMovieMotionHumanPreparedTrack =>
        prepareHumanJointTrack({
          start: rise,
          end,
          weight,
          bone: bone as AutoMovieHumanoidBone,
          angles: [
            {
              type: "stop",
              time,
              value: { x: angles![0], y: angles![1], z: angles![2] },
            },
          ],
          blend: "replace",
        }),
    ),
    // Aim the posed phalanx after the hand shape places its joints.
    prepareHumanAimTrack({
      start: rise,
      end,
      weight,
      input,
      bones: [hand, finger],
      weights: [1, 1],
      // The first phalanx's own line, knuckle to middle joint, in its frame.
      axis: AutoMovieEngineVector3.normalize(
        AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.inverse(knuckle.worldRotation),
          AutoMovieEngineVector3.subtract(
            bones[
              left
                ? AutoMovieEngineBoneIndex.leftIndexIntermediate
                : AutoMovieEngineBoneIndex.rightIndexIntermediate
            ]!.worldPosition,
            knuckle.worldPosition,
          ),
        ),
      ),
    }),
  ];
  return prepareHumanPart({
    tracks,
    inputs: [{ name: input, target: props.target }],
    events: [
      { name: "point", time },
      ...(relax === undefined
        ? []
        : [{ name: "relax", time: relax }]),
    ],
    defaults: [margin.use],
  });
}
