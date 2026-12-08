import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanHandFrame } from "../../authoring/AutoMovieMotionHumanHandFrame";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanEvaluator } from "../../perform/AutoMovieMotionHumanEvaluator";
import { AutoMovieMotionHumanPosture } from "../../posture/AutoMovieMotionHumanPosture";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareSolveHumanPinch } from "../collider-placement/prepareSolveHumanPinch";
import type { IHumanFastenGeometry as IPrepareHumanFastenGeometryHumanFastenGeometry } from "../fastening/prepare-human-fasten-geometry/IHumanFastenGeometry";
import { prepare as prepareHumanFastenGeometryPrepare } from "../fastening/prepare-human-fasten-geometry/prepare";
import type { IHumanTurningButton as IPrepareHumanHandTurningButtonHumanTurningButton } from "../fastening/prepare-human-hand-turning-button/IHumanTurningButton";
import { prepare as prepareHumanHandTurningButtonPrepare } from "../fastening/prepare-human-hand-turning-button/prepare";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import { orderHumanTracks } from "../part-composition/orderHumanTracks";
import { ZERO } from "../reference-frames/ZERO";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import type { IHumanLimbKey } from "./IHumanLimbKey";
import { COMMAND } from "./prepare-human-hand-fasten/COMMAND";
import { digitTracks } from "./prepare-human-hand-fasten/digitTracks";
import { pinchWrist } from "./prepare-human-hand-fasten/pinchWrist";
import { reachable } from "./prepare-human-hand-fasten/reachable";
import { steady } from "./prepare-human-hand-fasten/steady";
import { turningStroke } from "./prepare-human-hand-fasten/turningStroke";
import { prepareHumanLimbTrack } from "./prepareHumanLimbTrack";
import {
  prepareHumanStopScalarCurve,
} from "./prepareHumanStopScalarCurve";

/** Prepare a rigid pinch, its Cartesian stroke and the matching slider drive. */
export function prepareHumanHandFasten<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanHand.IFasten<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const { phases, side }: typeof props = props;
  const start: number = phases.time(props.start);
  const at: number = phases.time(props.time);
  const until: number = phases.time(props.holdEnd);
  const back: number | undefined =
    props.end === undefined ? undefined : phases.time(props.end);
  if (
    start < 0 ||
    at <= start ||
    until <= at ||
    (back !== undefined && back <= until) ||
    (back ?? until) > phases.end
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "at",
      value: { start, at, until, back },
      reason: "the approach, stroke and any return need positive time on the phase clock",
      fix: "order start, time, holdEnd and any end within the phases",
    });
  const contactEnd: number = back === undefined ? phases.end : until;
  const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
    AutoMovieMotionHumanPosture.prepareDisplay(
      context.body,
      context.entry.pose,
    );
  const beneath: ReturnType<typeof prepareHumanBeneath> =
    prepareHumanBeneath(context);
  function pose(base: IAutoMovieMotionHumanPosture): IAutoMoviePose {
    return context.beneath?.length ? display(base) : context.entry.pose;
  }
  const hand: AutoMovieHumanoidBone = `${side}Hand`;
  const lower: AutoMovieHumanoidBone = `${side}LowerArm`;
  const upper: AutoMovieHumanoidBone = `${side}UpperArm`;
  const arm: readonly AutoMovieHumanoidBone[] = [hand, lower, upper];
  if (arm.some((bone: AutoMovieHumanoidBone): boolean => !context.body.topology.reachableBones.includes(bone)))
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "fastener",
      value: side,
      reason: `the performer lacks the ${side} arm chain`,
      fix: "use a hand with a complete arm chain",
    });
  const bonesOf: ReturnType<typeof preparePoseBones> =
    preparePoseBones(context.body, arm);
  const startPose: IAutoMoviePose = pose(beneath(start));
  const startBones: IAutoMovieResolvedBones = bonesOf(startPose);
  const wrist: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.bone(
    startBones[AutoMovieEngineBoneIndex[hand]]!,
  );
  const touch: IAutoMovieMotionHumanDefault.IValued = AutoMovieMotionHumanDefaults.value(
    context,
    { key: "contact.touch" },
  );
  const margin: IAutoMovieMotionHumanDefault.IValued = AutoMovieMotionHumanDefaults.value(
    context,
    { key: "reach.margin" },
  );
  const direction: "close" | "open" = props.direction ?? "close";
  const fastener: IAutoMovieMotionHumanHand.IFastener = props.fastener;
  const turning: IPrepareHumanHandTurningButtonHumanTurningButton | undefined = fastener.type === "button" && fastener.turn !== undefined
    ? prepareHumanHandTurningButtonPrepare(
        context,
        fastener,
        fastener.turn,
        direction,
        at,
        wrist.position,
        touch.value as number,
      )
    : undefined;
  const geometry: IPrepareHumanFastenGeometryHumanFastenGeometry = turning === undefined
    ? prepareHumanFastenGeometryPrepare(
        context,
        fastener,
        direction,
        at,
        wrist.position,
        touch.value as number,
      )
    : turningStroke(turning);
  const gap: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    geometry.thumb,
    geometry.index,
  );
  const width: number = AutoMovieEngineVector3.length(gap);
  const pinch: IAutoMovieMotionHumanHand.IPinched = reachable(() => {
    context.work?.({
      kind: "fit",
      operation: "solveHumanPinch",
      command: COMMAND,
    });
    return prepareSolveHumanPinch(context.body, side)({ type: "width", width });
  });
  const pinched: IAutoMovieRigidTransform = pinchWrist(
    pinch,
    geometry,
    gap,
    wrist,
  );
  const wristInFace: IAutoMovieRigidTransform | undefined = turning === undefined
    ? undefined
    : AutoMovieEngineRigidTransform.prepareRelative(turning.first)(pinched);
  const fastened: IAutoMovieRigidTransform = turning === undefined
    ? {
        position: AutoMovieEngineVector3.add(pinched.position, geometry.delta),
        rotation: pinched.rotation,
      }
    : AutoMovieEngineRigidTransform.prepareCompose(turning.last)(wristInFace!);
  const { upperArm, forearm }: IAutoMovieMotionHumanActionContext["body"]["measure"] = context.body.measure;
  const reach: number = Math.sqrt(
    upperArm * upperArm + forearm * forearm +
      2 * upperArm * forearm * Math.cos(((margin.value as number) * Math.PI) / 180),
  );
  function key(
    time: number,
    base: IAutoMoviePose,
    target?: IAutoMovieRigidTransform,
    frame?: IAutoMovieRigidTransform,
    local?: IAutoMovieRigidTransform,
  ): IHumanLimbKey {
    const bones: IAutoMovieResolvedBones = time === start
      ? startBones
      : bonesOf(base);
    const shown: IAutoMovieRigidTransform = target ?? AutoMovieEngineRigidTransform.bone(bones[AutoMovieEngineBoneIndex[hand]]!);
    if (target !== undefined) {
      const distance: number = AutoMovieEngineVector3.distance(
        bones[AutoMovieEngineBoneIndex[upper]]!.worldPosition,
        target.position,
      );
      if (distance > reach + AutoMovieEngineFilmTolerance.REFINEMENT)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "fastener",
          value: distance,
          feasible: { kind: "range", minimum: 0, maximum: reach, unit: "m" },
          reason: `the ${side} wrist needs ${distance} m of reach at ${time} s`,
          fix: "bring the fastener nearer to the reaching hand",
        });
    }
    const wristGoal: IAutoMovieRigidTransform = frame === undefined
      ? shown
      : (local ?? AutoMovieEngineRigidTransform.prepareRelative(frame)(shown));
    const elbow: IAutoMovieVector3 = bones[AutoMovieEngineBoneIndex[lower]]!.worldPosition;
    return {
      type: "stop",
      time,
      pose: base,
      ...(frame === undefined ? {} : { frame }),
      goal: {
        point: wristGoal.position,
        rotation: wristGoal.rotation,
        bend: frame === undefined
          ? elbow
          : AutoMovieEngineRigidTransform.prepareLocalPoint(frame)(elbow),
        reach: "exact",
        ...(local === undefined ? {} : { freedom: { type: "fixed" } }),
      },
    };
  }
  const atBase: IAutoMovieMotionHumanPosture = beneath(at);
  const untilBase: IAutoMovieMotionHumanPosture = beneath(until);
  const backPose: IAutoMoviePose | undefined =
    back === undefined ? undefined : pose(beneath(back));
  // MoveIt's Cartesian interpolation takes a straight translation between
  // wrist poses. The two stop keys put it on the same Flash–Hogan curve as
  // the slider, with fixed rotation and a fixed digit posture over the stroke.
  const input: string | undefined = turning === undefined
    ? undefined
    : `fasten.${side}:${geometry.subject}:${geometry.thumbSite}`;
  const mid: number = (at + until) / 2;
  const middle: IAutoMovieRigidTransform | undefined = turning?.frame(0.5);
  const midBase: IAutoMovieMotionHumanPosture | undefined = middle === undefined
    ? undefined
    : beneath(mid);
  const limbs: IAutoMovieMotionHumanPreparedLimb[] = [reachable(() =>
    prepareHumanLimbTrack({
      body: context.body,
      limb: `${side}Arm`,
      start,
      end: turning === undefined ? (back ?? phases.end) : contactEnd,
      ...(input === undefined ? {} : { input }),
      keys: [
        key(start, startPose, undefined, turning?.first),
        key(at, pose(atBase), pinched, turning?.first, wristInFace),
        ...(middle === undefined ? [] : [key(
          mid, pose(midBase!), AutoMovieEngineRigidTransform.prepareCompose(middle)(wristInFace!), middle, wristInFace,
        )]),
        key(until, pose(untilBase), fastened, turning?.last, wristInFace),
        ...(back === undefined || turning !== undefined ? [] : [key(back, backPose!)]),
      ],
      command: COMMAND,
      ...(context.work === undefined ? {} : { work: context.work }),
    }),
  )];
  if (turning !== undefined && back !== undefined)
    limbs.push(reachable(() => prepareHumanLimbTrack({
      body: context.body,
      limb: `${side}Arm`,
      start: until,
      end: back,
      keys: [key(until, pose(untilBase), fastened), key(back, backPose!)],
      command: COMMAND,
      ...(context.work === undefined ? {} : { work: context.work }),
    })));
  const suffix: "Left" | "Right" = side === "left" ? "Left" : "Right";
  const part: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({
    tracks: [...limbs, ...digitTracks(pinch, start, at, until, back, phases.end, startPose, backPose)],
    inputs: turning === undefined ? [] : [{ name: input!, target: turning.thumb }],
    drives: [{
      prop: geometry.subject,
      articulation: geometry.articulation,
      // Keep the authored travel at the strict stops in the placed action.
      travel: prepareHumanStopScalarCurve(
        { type: "stop", time: at, value: geometry.from },
        { type: "stop", time: until, value: geometry.to },
      ),
    }, ...(turning === undefined ? [] : [{
      prop: turning.subject,
      articulation: turning.hinge,
      travel: prepareHumanStopScalarCurve(
        {
          type: "stop",
          time: at,
          value: turning.angleFrom,
        },
        {
          type: "stop",
          time: until,
          value: turning.angleTo,
        },
      ),
    }])],
    contacts: [
      {
        part: hand,
        kind: "grip",
        region: `thumbPad${suffix}`,
        start: at / phases.end,
        end: contactEnd / phases.end,
        support: { kind: "prop", subject: geometry.subject, point: geometry.thumbSite, carries: false },
      },
      {
        part: hand,
        kind: "grip",
        region: `indexPad${suffix}`,
        start: at / phases.end,
        end: contactEnd / phases.end,
        support: {
          kind: "prop", subject: geometry.subject, carries: false,
          point: geometry.indexSite ?? geometry.thumbSite,
        },
      },
    ],
    events: [{ name: "pinched", time: at }, { name: "fastened", time: until }],
    defaults: [touch.use, margin.use],
  });
  const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
    AutoMovieMotionHumanEvaluator.prepareRead(context.body, {
      ...part,
      tracks: orderHumanTracks(part.tracks, part.inputs),
      end: phases.end,
      interrupts: {},
    });
  const thumb: ReturnType<typeof AutoMovieMotionHumanHandFrame.prepareOfPose> =
    AutoMovieMotionHumanHandFrame.prepareOfPose(context.body, side, "thumbPad");
  const index: ReturnType<typeof AutoMovieMotionHumanHandFrame.prepareOfPose> =
    AutoMovieMotionHumanHandFrame.prepareOfPose(context.body, side, "indexPad");
  // The arm evaluator clamps joints. Check the displayed pads after that
  // clamp, since a fitted wrist goal alone does not establish contact.
  const checks: readonly (readonly [number, number, IAutoMovieMotionHumanPosture, IAutoMovieRigidTransform | undefined])[] = [
    [at, 0, atBase, turning?.first],
    ...(middle === undefined ? [] : [[mid, 0.5, midBase!, middle] as const]),
    [until, 1, untilBase, turning?.last],
  ];
  for (const [time, share, base, frame] of checks) {
    const inputs: IAutoMovieMotionFrameSample[] = frame === undefined
      ? []
      : [
          {
            transform: frame,
            velocity: ZERO,
            angularVelocity: ZERO,
            acceleration: ZERO,
          },
        ];
    const shown: IAutoMoviePose = display(read(time, inputs, undefined, base));
    const thumbPoint: IAutoMovieVector3 = frame?.position ?? AutoMovieEngineVector3.addScaled(geometry.thumb, geometry.delta, share);
    const indexPoint: IAutoMovieVector3 = frame === undefined
      ? AutoMovieEngineVector3.addScaled(geometry.index, geometry.delta, share)
      : AutoMovieEngineRigidTransform.preparePoint(frame)(turning!.indexLocal);
    const miss: number = Math.max(
      AutoMovieEngineVector3.distance(thumb(shown).point, thumbPoint),
      AutoMovieEngineVector3.distance(index(shown).point, indexPoint),
    );
    if (miss > AutoMovieEngineFilmTolerance.SITE)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "fastener",
        value: miss,
        feasible: { kind: "range", minimum: 0, maximum: AutoMovieEngineFilmTolerance.SITE, unit: "m" },
        reason: `the displayed ${side} pinch misses its faces by ${miss} m at ${time} s`,
        fix: "move or turn the fastener so the hand can meet both faces",
      });
  }
  return props.steady === undefined
    ? part
    : joinHumanParts([
        part,
        steady(context, props, props.steady, at, contactEnd),
      ]);
}
