import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieJointPose,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanLimbKey } from "./IHumanLimbKey";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import { orderHumanTracks } from "../part-composition/orderHumanTracks";
import { prepareHumanJointTrack } from "./prepareHumanJointTrack";
import { prepareHumanLimbTrack } from "./prepareHumanLimbTrack";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import {
  prepareHumanStopScalarCurve,
} from "./prepareHumanStopScalarCurve";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanEvaluator } from "../../perform/AutoMovieMotionHumanEvaluator";
import { AutoMovieMotionHumanPosture } from "../../posture/AutoMovieMotionHumanPosture";
import {
  prepareAlignHumanHandSurface,
} from "../hand-kinematics/prepareAlignHumanHandSurface";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareSolveHumanPinch } from "../collider-placement/prepareSolveHumanPinch";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanHandFrame } from "../../authoring/AutoMovieMotionHumanHandFrame";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import type { IHumanTurningButton as IPrepareHumanHandTurningButtonHumanTurningButton } from "../fastening/prepare-human-hand-turning-button/IHumanTurningButton";
import { prepare as prepareHumanHandTurningButtonPrepare } from "../fastening/prepare-human-hand-turning-button/prepare";
import type { IHumanFastenGeometry as IPrepareHumanFastenGeometryHumanFastenGeometry } from "../fastening/prepare-human-fasten-geometry/IHumanFastenGeometry";
import { prepare as prepareHumanFastenGeometryPrepare } from "../fastening/prepare-human-fasten-geometry/prepare";
import { fastenAffordance } from "../fastening/prepare-human-fasten-geometry/fastenAffordance";
import { fixedFastenProp } from "../fastening/prepare-human-fasten-geometry/fixedFastenProp";
import { fastenSite as prepareHumanFastenGeometryFastenSite } from "../fastening/prepare-human-fasten-geometry/fastenSite";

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

const COMMAND: string = "AutoMovieMotionHumanHand.fasten";

/** The common pinch geometry at the beginning of a turning stroke. */
function turningStroke(turning: IPrepareHumanHandTurningButtonHumanTurningButton): IPrepareHumanFastenGeometryHumanFastenGeometry {
  return {
    subject: turning.subject,
    articulation: turning.slider,
    from: turning.from,
    to: turning.to,
    thumb: turning.first.position,
    index: AutoMovieEngineRigidTransform.preparePoint(turning.first)(
      turning.indexLocal,
    ),
    delta: AutoMovieEngineVector3.subtract(
      turning.last.position,
      turning.first.position,
    ),
    forward: AutoMovieEngineRigidTransform.prepareDirection(turning.first)({
      x: 1,
      y: 0,
      z: 0,
    }),
    thumbSite: turning.thumb.site,
    indexSite: turning.index.site,
  };
}

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/** Place the solved pad line on the authored pad line, with the entry roll. */
function pinchWrist(
  pinch: IAutoMovieMotionHumanHand.IPinched,
  geometry: IPrepareHumanFastenGeometryHumanFastenGeometry,
  gap: IAutoMovieVector3,
  entry: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(gap);
  const carryForward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    entry.rotation,
    pinch.contact,
  );
  const forward: IAutoMovieVector3 =
    AutoMovieEngineVector3.length(AutoMovieEngineVector3.cross(axis, carryForward)) > AutoMovieEngineFilmTolerance.REFINEMENT
      ? carryForward
      : geometry.forward;
  const rotation: IAutoMovieQuaternion = prepareAlignHumanHandSurface({
    normal: pinch.axis,
    forward: pinch.contact,
  })({ normal: axis, forward });
  const middle: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    geometry.index,
    gap,
    0.5,
  );
  return {
    position: AutoMovieEngineVector3.subtract(
      middle,
      AutoMovieEngineQuaternion.rotateVector(rotation, pinch.contact),
    ),
    rotation,
  };
}

/** Close once at the stroke and keep the digits fixed until their release. */
function digitTracks(
  pinch: IAutoMovieMotionHumanHand.IPinched,
  start: number,
  at: number,
  until: number,
  back: number | undefined,
  end: number,
  entry: IAutoMoviePose,
  returned?: IAutoMoviePose,
): IAutoMovieMotionHumanPreparedJoint[] {
  return (Object.keys(pinch.joints) as AutoMovieHumanoidBone[]).map(
    (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedJoint => {
      const [x, y, z] = pinch.joints[bone]!;
      const held: IAutoMovieVector3 = { x, y, z };
      function read(pose: IAutoMoviePose): IAutoMovieVector3 {
        const joint: IAutoMovieJointPose | undefined = pose.joints.find(
          (candidate: IAutoMovieJointPose): boolean => candidate.bone === bone,
        );
        return { x: joint?.flexion ?? 0, y: joint?.abduction ?? 0, z: joint?.twist ?? 0 };
      }
      const angles: AutoMovieEngineMotionKeyCurve.IVectorKey[] = [
        { type: "stop", time: start, value: read(entry) },
        { type: "stop", time: at, value: held },
        { type: "stop", time: until, value: held },
      ];
      if (back !== undefined) angles.push({ type: "stop", time: back, value: read(returned!) });
      return prepareHumanJointTrack({ bone, start, end: back ?? end, blend: "replace", angles });
    },
  );
}

/** The other hand braces its fixed site during the stroke. */
function steady<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanHand.IFasten<Instant>,
  site: IAutoMovieMotionFrameTargetSite,
  at: number,
  contactEnd: number,
): IAutoMovieMotionHumanPreparedPart {
  const subject: string | undefined = site.entity;
  if (subject === undefined)
    fastenAffordance("steady", site, "the brace needs a prop site", "name the prop holding the brace");
  const reader: IAutoMovieMotionHumanPropReader = fixedFastenProp(
    context,
    subject,
    "steady",
  );
  const affordance: IAutoMovieAffordance = prepareHumanFastenGeometryFastenSite(
    reader,
    site.site,
    "steady",
  );
  if (affordance.rides !== undefined ||
      ["slider", "hinge", "knob", "wheel", "button", "pedal", "trigger", "crank"].includes(affordance.kind))
    fastenAffordance("steady", site, "the brace must stay fixed in the prop's frame", "name a stationary brace");
  const side: AutoMovieHumanSide = props.side === "left" ? "right" : "left";
  const frame: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareCompose(reader.frame(context.offset + at))(
    {
      position: affordance.frame.translation,
      rotation: affordance.frame.rotation,
    },
  );
  const arm: IAutoMovieMotionHumanPreparedPart = reachable(() =>
    AutoMovieMotionHumanReach.arm(context, {
      phases: props.phases,
      side,
      start: props.start,
      ...(props.end === undefined ? {} : { back: props.end }),
      recourse: [],
      shape: "point",
      stages: [
        {
          type: "goal",
          goal: {
            effector: { type: "hand", side, surface: "indexTip" },
            target: { type: "world", transform: frame },
            align: "contact",
          },
          start: props.time,
          end: props.holdEnd,
        },
      ],
    }),
  );
  const contact: IAutoMovieMotionHumanPreparedContact = {
    part: `${side}Hand`,
    kind: "bear",
    region: side === "left" ? "indexTipLeft" : "indexTipRight",
    start: at / props.phases.end,
    end: contactEnd / props.phases.end,
    load: 0,
    support: { kind: "prop", subject, point: site.site },
  };
  return { ...arm, contacts: [...arm.contacts, contact] };
}

/** Keep the public refusal axis for an unreachable pinch or arm. */
function reachable<Result>(prepare: () => Result): Result {
  try {
    return prepare();
  } catch (error: unknown) {
    if (!(error instanceof AutoMovieMotionHumanRefusal) || error.axis === "fastener")
      throw error;
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "fastener",
      value: error.value,
      feasible: error.feasible,
      reason: error.reason,
      fix: error.fix,
    });
  }
}
